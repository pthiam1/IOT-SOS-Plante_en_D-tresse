const express = require('express');
const cors = require('cors');
const { WebSocketServer } = require('ws');
const { Pool } = require('pg');
const { SerialPort } = require('serialport');
const { ReadlineParser } = require('@serialport/parser-readline');

const app = express();
const httpPort = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// --- BASE DE DONNÉES ---
const pool = new Pool({
  host: process.env.POSTGRES_HOST || 'localhost',
  user: process.env.POSTGRES_USER || 'user',
  password: process.env.POSTGRES_PASSWORD || 'pass',
  database: process.env.POSTGRES_DB || 'sensors',
  port: 5432
});

// Création table + ajout colonne relay si elle n'existe pas
async function initDb() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS sensor_data (
      id SERIAL PRIMARY KEY,
      sensor_name TEXT NOT NULL,
      value INTEGER NOT NULL,
      relay BOOLEAN DEFAULT false,
      created_at TIMESTAMP NOT NULL DEFAULT NOW()
    );
  `);

  // Patch si colonne manquante
  try {
    await pool.query(`ALTER TABLE sensor_data ADD COLUMN relay BOOLEAN DEFAULT false;`);
    console.log("Colonne relay ajoutée.");
  } catch (e) {
    // Ignore si déjà existante
  }

  console.log("Table sensor_data OK");
}

initDb();

// --- ROUTES ---
app.get('/api/data', async (req, res) => {
  const result = await pool.query(
    'SELECT * FROM sensor_data ORDER BY created_at DESC LIMIT 200'
  );
  res.json(result.rows);
});

app.get('/api/latest', async (req, res) => {
  const result = await pool.query(
    'SELECT * FROM sensor_data ORDER BY created_at DESC LIMIT 1'
  );
  res.json(result.rows[0] || null);
});

// Serveur HTTP
const server = app.listen(httpPort, () => {
  console.log(`API HTTP sur http://localhost:${httpPort}`);
});

// --- WEBSOCKET ---
const wss = new WebSocketServer({ server });

function broadcast(obj) {
  const msg = JSON.stringify(obj);
  wss.clients.forEach(c => c.readyState === 1 && c.send(msg));
}

wss.on("connection", (socket) => {
  console.log("Client WebSocket connecté");

  socket.on("message", (raw) => {
    try {
      const msg = JSON.parse(raw);
      
      // Recevoir les settings mis à jour via WebSocket
      if (msg.type === "settings_update" && msg.payload) {
        console.log("📨 Settings reçus via WebSocket:", msg.payload);
        
        // Fusionner avec les settings courants
        currentSettings = Object.assign(currentSettings, msg.payload);
        
        // Envoyer immédiatement à l'Arduino
        sendSettingsToSerial(currentSettings);
        
        // Broadcaster à tous les clients
        broadcast({ type: "settings_update", payload: currentSettings });
        console.log("📤 Settings broadcastés aux clients");
      }
      
      // Ancien format: command avec action/value
      if (msg.type === "command" && msg.payload) {
        const { action, value } = msg.payload;

        // Broadcast éventuel vers les autres clients
        broadcast({ type: "command", payload: msg.payload });

        // forward to serial if port open
        if (port && port.isOpen) {
          if (action === "BUZZER") port.write(`BUZZER:${value}\n`);
          else if (action === "AUTO_WATER") port.write(`AUTO_WATER:${value}\n`);
          else if (action === "MIN") port.write(`MIN:${value}\n`);
          else if (action === "MAX") port.write(`MAX:${value}\n`);
        }
      }
    } catch (err) {
      console.warn("WS message error", err);
    }
  });

  socket.on("close", () => console.log("Client WS déconnecté"));
});

// --- PORT SÉRIE ---
const serialPath = process.env.SERIAL_PORT || '/dev/ttyACM1';
const baudRate = parseInt(process.env.SERIAL_BAUD || '9600', 10);

// Delais pour tolérer un démarrage rapide du conteneur Docker
const startupDelayMs = parseInt(process.env.SERIAL_STARTUP_DELAY || '1500', 10); // attendre avant d'ouvrir le port
const reconnectDelayMs = parseInt(process.env.SERIAL_RECONNECT_DELAY || '2000', 10);

console.log(`(Serial) will connect to ${serialPath} @ ${baudRate} after ${startupDelayMs}ms`);

let port = null;
let parser = null;
let portOpening = false;

function attachParser(p) {
  parser = p.pipe(new ReadlineParser({ delimiter: '\n' }));

  parser.on('data', async rawLine => {
    const line = rawLine.trim();
    if (!line.startsWith('{')) return console.warn('Fragment ignoré :', line);

    console.log('Reçu du port série:', line);

    try {
      const { sensor, value, relay } = JSON.parse(line);
      if (sensor !== 'humidity') return;
      if (isNaN(value)) return;

      const result = await pool.query(
        `INSERT INTO sensor_data(sensor_name, value, relay)
         VALUES ($1, $2, $3) RETURNING *`,
        [sensor, value, relay]
      );

      const row = result.rows[0];
      broadcast({ type: 'new_value', payload: row });
    } catch (err) {
      console.error('Erreur parsing JSON:', err.message || err);
      console.debug('Ligne brute invalide:', line);
    }
  });

  parser.on('error', err => {
    console.error('Parser error:', err);
  });
}

async function openSerial() {
  if (portOpening) return;
  portOpening = true;
  try {
    await new Promise(r => setTimeout(r, startupDelayMs));

    console.log(`Tentative d'ouverture du port série ${serialPath}`);
    port = new SerialPort({ path: serialPath, baudRate, autoOpen: false });

    port.open(err => {
      portOpening = false;
      if (err) {
        console.error('Erreur ouverture port série :', err.message);
        scheduleReconnect();
        return;
      }

      console.log('Port série ouvert.');
      attachParser(port);

      // Dès que le port est ouvert, renvoyer les settings courants
      try {
        sendSettingsToSerial(currentSettings);
      } catch (e) {
        console.warn('Erreur en envoyant les settings au port après ouverture:', e && e.message ? e.message : e);
      }
    });

    port.on('close', () => {
      console.warn('Port série fermé. Reconnexion dans', reconnectDelayMs, 'ms');
      scheduleReconnect();
    });

    port.on('error', err => {
      console.error('Erreur port série:', err.message || err);
      // on ferme et on reconnecte
      try { port.close(); } catch (e) {}
    });
  } catch (e) {
    portOpening = false;
    console.error('openSerial caught error:', e);
    scheduleReconnect();
  }
}

function scheduleReconnect() {
  try {
    if (parser) { parser.removeAllListeners(); parser = null; }
    if (port) { try { port.removeAllListeners(); port = null; } catch (e) {} }
  } catch (e) {}
  setTimeout(() => openSerial(), reconnectDelayMs);
}

// Démarrer la connexion série
openSerial();

// helper: envoie les settings simples (BUZZER/AUTO_WATER/MIN/MAX) au port série si disponible
function sendSettingsToSerial(settings) {
  if (!settings || !port) return;
  try {
    if (port && port.isOpen) {
      if (typeof settings.buzzerEnabled === 'boolean') {
        const cmd = `BUZZER:${settings.buzzerEnabled ? 1 : 0}\n`;
        port.write(cmd);
        console.log(`📢 → Arduino [Buzzer] ${settings.buzzerEnabled ? "ACTIVÉ" : "DÉSACTIVÉ"}`);
      }
      if (typeof settings.autoWatering === 'boolean') {
        const cmd = `AUTO_WATER:${settings.autoWatering ? 1 : 0}\n`;
        port.write(cmd);
        console.log(`💧 → Arduino [Arrosage] ${settings.autoWatering ? "ACTIVÉ" : "DÉSACTIVÉ"}`);
      }
      if (typeof settings.min === 'number') {
        const cmd = `MIN:${settings.min}\n`;
        port.write(cmd);
        console.log(`📊 → Arduino [Seuil Min] ${settings.min}%`);
      }
      if (typeof settings.max === 'number') {
        const cmd = `MAX:${settings.max}\n`;
        port.write(cmd);
        console.log(`📊 → Arduino [Seuil Max] ${settings.max}%`);
      }
    } else {
      console.log('⏳ Port série non ouvert: settings mis en mémoire, seront envoyés à l\'ouverture.');
    }
  } catch (err) {
    console.warn("❌ Impossible d'envoyer paramètres série:", err && err.message ? err.message : err);
  }
}

// --- SETTINGS: endpoint pour recevoir paramètres depuis le frontend ---
let currentSettings = { notifications: true, min: 20, max: 70, buzzerEnabled: true, autoWatering: true };

app.get('/api/settings', (req, res) => {
  res.json(currentSettings);
});

app.post('/api/settings', (req, res) => {
  const body = req.body || {};
  
  console.log("📨 Settings reçus via HTTP POST:", body);
  
  // merge minimalement
  currentSettings = Object.assign(currentSettings, body);

  // broadcast aux clients websocket
  broadcast({ type: 'settings_update', payload: currentSettings });
  console.log("📤 Settings broadcastés aux clients WebSocket");

  // si le port série est ouvert, envoyer des commandes simples en texte
  try {
    // déléguer à la fonction d'envoi qui gère l'état du port
    sendSettingsToSerial(currentSettings);
  } catch (err) {
    console.warn("❌ Impossible d'envoyer paramètres série:", err.message || err);
  }

  res.json({ ok: true, settings: currentSettings });
});
