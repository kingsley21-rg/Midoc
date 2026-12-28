import { Router } from 'express';
import { pool } from './db.js';
import { requireAuth } from './auth.js';

const text = (x, max) => typeof x === 'string' && x.trim().length > 0 && x.length <= max;
const whole = (n, min, max) => Number.isInteger(n) && n >= min && n <= max;

// Each list: how to check an entry, clear it and save it again.
const label = (kind) => ({
  valid: (x) => text(x, 200),
  clear: `DELETE FROM records WHERE user_id = $1 AND kind = '${kind}'`,
  insert: `INSERT INTO records (user_id, kind, label)
    SELECT $1, '${kind}', trim(x) FROM jsonb_array_elements_text($2::jsonb) WITH ORDINALITY AS t(x, n) ORDER BY n`,
});

const lists = {
  conditions: label('condition'),
  allergies: label('allergy'),
  medications: label('medication'),
  contacts: {
    valid: (c) => text(c?.name, 100) && text(c?.phone, 30),
    clear: 'DELETE FROM contacts WHERE user_id = $1',
    insert: `INSERT INTO contacts (user_id, name, phone)
      SELECT $1, name, phone FROM jsonb_to_recordset($2::jsonb) AS t(name text, phone text)`,
  },
  readings: {
    valid: (r) => whole(r?.sys, 50, 300) && whole(r?.dia, 30, 200) && !Number.isNaN(Date.parse(r?.iso)),
    clear: 'DELETE FROM readings WHERE user_id = $1',
    insert: `INSERT INTO readings (user_id, systolic, diastolic, taken_at)
      SELECT $1, sys, dia, iso FROM jsonb_to_recordset($2::jsonb) AS t(sys int, dia int, iso timestamptz)`,
  },
};

export const records = Router();
records.use(requireAuth);

records.get('/', async (req, res) => {
  const id = [req.userId];
  const [labels, contacts, readings, limits] = await Promise.all([
    pool.query('SELECT kind, label FROM records WHERE user_id = $1 ORDER BY id', id),
    pool.query('SELECT name, phone FROM contacts WHERE user_id = $1 ORDER BY id', id),
    pool.query('SELECT systolic AS sys, diastolic AS dia, taken_at AS iso FROM readings WHERE user_id = $1 ORDER BY taken_at DESC', id),
    pool.query('SELECT high_sys AS "highSys", high_dia AS "highDia", low_sys AS "lowSys", low_dia AS "lowDia" FROM users WHERE id = $1', id),
  ]);
  const of = (kind) => labels.rows.filter((r) => r.kind === kind).map((r) => r.label);
  res.json({
    conditions: of('condition'),
    allergies: of('allergy'),
    medications: of('medication'),
    contacts: contacts.rows,
    readings: readings.rows,
    limits: limits.rows[0],
  });
});

records.put('/limits', async (req, res) => {
  const { highSys, highDia, lowSys, lowDia } = req.body ?? {};
  if (!(whole(lowSys, 50, 179) && whole(highSys, 50, 179) && whole(lowDia, 30, 119) && whole(highDia, 30, 119) && lowSys < highSys && lowDia < highDia))
    return res.status(400).json({ error: 'Those limits are not valid.' });
  await pool.query('UPDATE users SET high_sys = $2, high_dia = $3, low_sys = $4, low_dia = $5 WHERE id = $1',
    [req.userId, highSys, highDia, lowSys, lowDia]);
  res.json({ highSys, highDia, lowSys, lowDia });
});

// Replaces one list, for the signed-in user only.
records.put('/:group', async (req, res) => {
  const list = Object.hasOwn(lists, req.params.group) ? lists[req.params.group] : null;
  const items = req.body?.items;
  if (!list) return res.status(404).json({ error: 'Unknown list.' });
  if (!Array.isArray(items) || items.length > 1000 || !items.every(list.valid))
    return res.status(400).json({ error: 'Some entries are not valid.' });

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(list.clear, [req.userId]);
    await client.query(list.insert, [req.userId, JSON.stringify(items)]);
    await client.query('COMMIT');
    res.json({ items });
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
});
