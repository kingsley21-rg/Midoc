import express from 'express';
import { pool } from './db.js';

const app = express();
app.use(express.json());

app.get('/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ api: 'ok', database: 'ok' });
  } catch (err) {
    console.error(err.message);
    res.status(503).json({ api: 'ok', database: 'unreachable' });
  }
});

const port = process.env.PORT || 4000;
app.listen(port, () => console.log(`MiDoc API on http://localhost:${port}`));
