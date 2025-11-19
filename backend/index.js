const express = require('express');
const cors = require('cors');
const { WebSocketServer } = require('ws');
const { Pool } = require('pg');
const { SerialPort } = require('serialport');
const { ReadlineParser } = require('@serialport/parser-readline');

const app = express();
const httpPort = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Config DB via variables d'environnement (cf docker-compose)
const pool = new Pool({
  host: process.env.POSTGRES_HOST || 'localhost',
  user: process.env.POSTGRES_USER || 'user',
  password: process.env.POSTGRES_PASSWORD || 'pass',
  database: process.env.POSTGRES_DB || 'sensors',
  port: process.env.POSTGRES_PORT ? parseInt(process.env.POSTGRES_PORT) : 5432
});

// Création de la table si elle n'existe pas
async function initDb() {
  const query = `
    CREATE TABLE IF NOT EXISTS sensor_data (
      id SERIAL PRIMARY KEY,
      sensor_name TEXT NOT NULL,
      value INTEGER NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT NOW()
    );
  `;
  await pool.query(query);
  console.log('Table sensor_data OK');
}

initDb().catch(err => {
  console.error('Erreur init DB', err);
  process.exit(1);
});

// Routes REST simples

// Dernières valeurs (ex: 100 dernières)
app.get('/api/data', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM sensor_data ORDER BY created_at DESC LIMIT 100'
    );
    res.json(result.rows);
  } catch (err) {
    console.error('Erreur /api/data', err);
    res.status(500).json({ error: 'internal error' });
  }
});

// Dernière valeur seulement
app.get('/api/latest', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM sensor_data ORDER BY created_at DESC LIMIT 1'
    );
    res.json(result.rows[0] || null);
  } catch (err) {
    console.error('Erreur /api/latest', err);
    res.status(500).json({ error: 'internal error' });
  }
});

// Démarrage du serveur HTTP
const server = app.listen(httpPort, () => {
  console.log(`API HTTP sur http://localhost:${httpPort}`);
});

// WebSocket attaché au même serveur HTTP
const wss = new WebSocketServer({ server });

function broadcastToClients(obj) {
  const message = JSON.stringify(obj);
  wss.clients.forEach(client => {
    if (client.readyState === 1) {
      client.send(message);
    }
  });
}

wss.on('connection', () => {
  console.log('Client WebSocket connecté');
});

// Lecture du port série pour recevoir les données Arduino
const serialPath = process.env.SERIAL_PORT || '/dev/ttyACM1'; // adapter au besoin
const baudRate = 9600;

console.log(`Connexion au port série ${serialPath} @ ${baudRate}`);

const port = new SerialPort({ path: serialPath, baudRate }, (err) => {
  if (err) {
    console.error('Erreur ouverture port série :', err.message);
  }
});

const parser = port.pipe(new ReadlineParser({ delimiter: '\n' }));

parser.on('data', async (line) => {
  line = line.trim();
  if (!line) return;
  console.log('Reçu du port série:', line);

  try {
    const data = JSON.parse(line);

    // Arduino envoie { "humidity": 123 }
    const sensorName = "humidity";
    const value = parseInt(data.humidity, 10);

    if (isNaN(value)) {
      console.warn('Valeur non valide, ignorée');
      return;
    }

    // Insérer en BD
    const result = await pool.query(
      'INSERT INTO sensor_data(sensor_name, value) VALUES($1, $2) RETURNING *',
      [sensorName, value]
    );

    const row = result.rows[0];

    // Broadcast via WebSocket
    broadcastToClients({
      type: 'new_value',
      payload: row
    });

  } catch (err) {
    console.error('Erreur traitement ligne série', err);
  }
});


port.on('error', (err) => {
  console.error('Erreur port série :', err.message);
});
