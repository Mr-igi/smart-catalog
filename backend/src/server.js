import express from 'express';
import cors from 'cors';
import config from './config.js';
import pool from './db.js';

const app = express();
app.use(cors());
app.use(express.json());

app.get('/api/health', async (req, res) => {
  const status = { api: 'ok', db: 'down' };
  try {
    await pool.query('SELECT 1');
    status.db = 'ok';
  } catch {
    // baza nije dostupna – vraćamo status "down"
  }
  res.status(status.db === 'ok' ? 200 : 503).json(status);
});

app.listen(config.port, () => {
  console.log(`API radi na http://localhost:${config.port}`);
});
