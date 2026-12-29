import nodemailer from 'nodemailer';
import { pool } from './db.js';

const { GMAIL_USER: user, GMAIL_APP_PASSWORD: pass } = process.env;
const mail = user && pass ? nodemailer.createTransport({ service: 'gmail', auth: { user, pass } }) : null;

export async function sendAlert(ownerId) {
  // Judge the saved reading here, not anything the app claims.
  const { rows } = await pool.query(
    `SELECT u.name, r.systolic AS sys, r.diastolic AS dia, u.high_sys, u.high_dia, u.low_sys, u.low_dia
     FROM readings r JOIN users u ON u.id = r.user_id
     WHERE r.user_id = $1 AND r.taken_at > now() - interval '15 minutes'
     ORDER BY r.taken_at DESC LIMIT 1`, [ownerId]);
  const r = rows[0];
  if (!r) return { sent: 0 };
  const urgent = r.sys >= 180 || r.dia >= 120;
  const outside = urgent || r.sys >= r.high_sys || r.dia >= r.high_dia || r.sys < r.low_sys || r.dia < r.low_dia;
  if (!outside) return { sent: 0 };

  // Claiming the time slot first stops duplicate emails.
  const people = (await pool.query(
    `UPDATE connections c SET last_alert_at = now() FROM users u
     WHERE u.id = c.viewer_id AND c.owner_id = $1 AND c.alerts AND c.see_readings AND NOT c.removed
       AND (c.last_alert_at IS NULL OR c.last_alert_at < now() - make_interval(mins => $2))
     RETURNING c.id, u.email`, [ownerId, urgent ? 5 : 30])).rows;
  if (!people.length) return { sent: 0 };
  if (!mail) throw new Error('Email is not set up in server/.env');

  const results = await Promise.allSettled(people.map((p) => mail.sendMail({
    from: { name: 'MiDoc', address: user },
    to: p.email,
    subject: `MiDoc: please check on ${r.name}`,
    text: `${r.name} saved a reading that needs attention. Please contact them now. If you cannot reach them and fear an emergency, call emergency services.\n\nOpen MiDoc for details.`,
  })));
  const failed = people.filter((_, i) => results[i].status === 'rejected').map((p) => p.id);
  if (failed.length) {
    console.error('Alert email failed:', results.find((x) => x.status === 'rejected').reason.message);
    await pool.query('UPDATE connections SET last_alert_at = NULL WHERE id = ANY($1)', [failed]);
  }
  return { sent: people.length - failed.length, failed: failed.length };
}
