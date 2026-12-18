import express from 'express';
import cors from 'cors';
import config from './config.js';
import pool from './db.js';
import { meili } from './meili.js';
import booksRouter from './routes/books.js';

const app = express();
app.use(cors());
app.use(express.json());

app.get('/api/health', async (req, res) => {
  const status = { api: 'ok', db: 'down', search: 'down' };
  try {
    await pool.query('SELECT 1');
    status.db = 'ok';
  } catch {
    // baza nije dostupna
  }
  try {
    await meili.health();
    status.search = 'ok';
  } catch {
    // Meilisearch nije pokrenut
  }
  const healthy = status.db === 'ok' && status.search === 'ok';
  res.status(healthy ? 200 : 503).json(status);
});

app.use('/api', booksRouter);

app.use((req, res) => res.status(404).json({ error: 'Ruta ne postoji' }));

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Greška na serveru' });
});

app.listen(config.port, () => {
  console.log(`API radi na http://localhost:${config.port}`);
});
