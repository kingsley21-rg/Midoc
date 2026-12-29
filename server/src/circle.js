import { randomBytes } from 'node:crypto';
import { Router } from 'express';
import { pool } from './db.js';
import { requireAuth } from './auth.js';
import { sendAlert } from './alerts.js';

export const circle = Router();
circle.use(requireAuth);

const isId = (x) => /^\d{1,15}$/.test(x);

circle.get('/', async (req, res) => {
  const [sharing, watching] = await Promise.all([
    pool.query(`SELECT c.id, u.name, u.email, c.see_records, c.see_readings, c.alerts FROM connections c
      JOIN users u ON u.id = c.viewer_id WHERE c.owner_id = $1 AND NOT c.removed ORDER BY c.id`, [req.userId]),
    pool.query(`SELECT c.id, u.name, c.favourite, c.removed FROM connections c
      JOIN users u ON u.id = c.owner_id WHERE c.viewer_id = $1 AND (c.favourite OR NOT c.removed) ORDER BY c.id`, [req.userId]),
  ]);
  res.json({ sharing: sharing.rows, watching: watching.rows });
});

circle.post('/invites', async (req, res) => {
  const records = req.body?.records === true;
  const readings = req.body?.readings === true;
  if (!records && !readings) return res.status(400).json({ error: 'Choose something to share.' });
  const code = randomBytes(8).toString('hex');
  await pool.query('INSERT INTO connections (owner_id, code, see_records, see_readings) VALUES ($1, $2, $3, $4)',
    [req.userId, code, records, readings]);
  res.status(201).json({ code });
});

circle.post('/join', async (req, res) => {
  const code = String(req.body?.code ?? '').trim().toLowerCase();
  // A new valid code replaces a connection the host had removed.
  await pool.query(
    `DELETE FROM connections x USING connections c WHERE c.code = $2 AND c.expires_at > now()
     AND x.owner_id = c.owner_id AND x.viewer_id = $1 AND x.removed`, [req.userId, code]);
  const { rowCount } = await pool.query(
    `UPDATE connections c SET viewer_id = $1, code = NULL
     WHERE code = $2 AND viewer_id IS NULL AND expires_at > now() AND owner_id <> $1
       AND NOT EXISTS (SELECT 1 FROM connections x WHERE x.owner_id = c.owner_id AND x.viewer_id = $1)`,
    [req.userId, code]);
  if (!rowCount) return res.status(400).json({ error: 'That code is wrong, used, expired, your own, or from someone you already follow.' });
  res.json({ joined: true });
});

circle.post('/alert', async (req, res) => res.json(await sendAlert(req.userId)));

circle.put('/:id/alerts', async (req, res) => {
  if (isId(req.params.id))
    await pool.query('UPDATE connections SET alerts = $3 WHERE id = $1 AND owner_id = $2 AND see_readings',
      [req.params.id, req.userId, req.body?.alerts === true]);
  res.json({ saved: true });
});

// The permission check happens here, on every request.
circle.get('/:id', async (req, res) => {
  const { rows } = isId(req.params.id)
    ? await pool.query('SELECT owner_id, see_records, see_readings, removed FROM connections WHERE id = $1 AND viewer_id = $2', [req.params.id, req.userId])
    : { rows: [] };
  const link = rows[0];
  if (!link) return res.status(404).json({ error: 'You no longer have access.' });
  if (link.removed) return res.status(403).json({ error: 'Access removed by host.' });
  const records = link.see_records
    ? (await pool.query('SELECT kind, label FROM records WHERE user_id = $1 ORDER BY kind, id', [link.owner_id])).rows
    : null;
  const readings = link.see_readings
    ? (await pool.query('SELECT systolic AS sys, diastolic AS dia, taken_at FROM readings WHERE user_id = $1 ORDER BY taken_at DESC LIMIT 10', [link.owner_id])).rows
    : null;
  res.json({ records, readings });
});

circle.put('/:id/favourite', async (req, res) => {
  if (isId(req.params.id))
    await pool.query('UPDATE connections SET favourite = $3 WHERE id = $1 AND viewer_id = $2',
      [req.params.id, req.userId, req.body?.favourite === true]);
  res.json({ saved: true });
});

// The host's removal is remembered, so the other person can be told. Leaving deletes it.
circle.delete('/:id', async (req, res) => {
  if (isId(req.params.id)) {
    const ids = [req.params.id, req.userId];
    await pool.query('UPDATE connections SET removed = true, see_records = false, see_readings = false WHERE id = $1 AND owner_id = $2', ids);
    await pool.query('DELETE FROM connections WHERE id = $1 AND viewer_id = $2', ids);
  }
  res.json({ removed: true });
});
