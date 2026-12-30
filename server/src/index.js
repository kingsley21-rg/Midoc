import express from 'express';
import cors from 'cors';
import { pool } from './db.js';
import { auth, requireAuth } from './auth.js';
import { records } from './records.js';
import { circle } from './circle.js';

const app = express(); app.set('trust proxy', 1);
app.use(cors({ origin: /^http:\/\/localhost:\d+$/ }));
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

app.use('/auth', auth);
app.use('/records', records);
app.use('/circle', circle);

app.get('/me', requireAuth, async (req, res) => {
  const { rows } = await pool.query('SELECT id, name, email, created_at FROM users WHERE id = $1', [req.userId]);
  if (!rows[0]) return res.status(404).json({ error: 'Account not found.' });
  res.json(rows[0]);
});

app.use((err, req, res, next) => {
  const status = err.status || 500;
  if (status === 500) console.error(err.message);
  res.status(status).json({ error: status === 500 ? 'Something went wrong.' : 'Bad request.' });
});

const port = process.env.PORT || 4000;
app.listen(port, () => console.log(`MiDoc API on http://localhost:${port}`));
