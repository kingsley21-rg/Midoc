import { Router } from 'express';
import { pool } from './db.js';
import { requireAuth } from './auth.js';

const kinds = { conditions: 'condition', allergies: 'allergy', medications: 'medication' };

export const records = Router();
records.use(requireAuth);

records.get('/', async (req, res) => {
  const { rows } = await pool.query('SELECT kind, label FROM records WHERE user_id = $1 ORDER BY id', [req.userId]);
  res.json(Object.fromEntries(
    Object.entries(kinds).map(([group, kind]) => [group, rows.filter((r) => r.kind === kind).map((r) => r.label)]),
  ));
});

// Replaces one list, for the signed-in user only.
records.put('/:group', async (req, res) => {
  const kind = Object.hasOwn(kinds, req.params.group) ? kinds[req.params.group] : null;
  const items = req.body?.items;
  if (!kind) return res.status(404).json({ error: 'Unknown list.' });
  if (!Array.isArray(items) || items.length > 100 || !items.every((x) => typeof x === 'string' && x.trim() && x.length <= 200))
    return res.status(400).json({ error: 'Each entry must be 1 to 200 characters, up to 100 entries.' });

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('DELETE FROM records WHERE user_id = $1 AND kind = $2', [req.userId, kind]);
    for (const label of items)
      await client.query('INSERT INTO records (user_id, kind, label) VALUES ($1, $2, $3)', [req.userId, kind, label.trim()]);
    await client.query('COMMIT');
    res.json({ items });
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
});
