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

wss.on("connection", () => console.log("Client WebSocket connecté"));

// --- PORT SÉRIE ---
const serialPath = process.env.SERIAL_PORT || '/dev/ttyACM1';
const baudRate = 9600;

console.log(`Connexion au port série ${serialPath} @ ${baudRate}`);

const port = new SerialPort({ path: serialPath, baudRate }, err => {
  if (err) console.error("Erreur ouverture port série :", err.message);
});

const parser = port.pipe(new ReadlineParser({ delimiter: '\n' }));

parser.on("data", async line => {
  line = line.trim();
  if (!line.startsWith("{")) return console.warn("Fragment ignoré :", line);

  console.log("Reçu du port série:", line);

  try {
    const { sensor, value, relay } = JSON.parse(line);

    if (sensor !== "humidity") return;
    if (isNaN(value)) return;

    const result = await pool.query(
      `INSERT INTO sensor_data(sensor_name, value, relay)
       VALUES ($1, $2, $3) RETURNING *`,
      [sensor, value, relay]
    );

    const row = result.rows[0];

    broadcast({ type: "new_value", payload: row });

  } catch (err) {
    console.error("Erreur parsing JSON:", err);
  }
});
