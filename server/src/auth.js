import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { rateLimit } from 'express-rate-limit';
import { pool } from './db.js';

const secret = process.env.JWT_SECRET;
if (!secret || secret.length < 32) throw new Error('JWT_SECRET in server/.env must be at least 32 characters');

const dummyHash = bcrypt.hashSync('not-a-real-password', 12);
const signToken = (id) => jwt.sign({ sub: String(id) }, secret, { expiresIn: '7d' });
const publicUser = ({ id, name, email }) => ({ id, name, email });
const clean = (value) => (typeof value === 'string' ? value.trim() : '');

export const auth = Router();
auth.use(rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, message: { error: 'Too many attempts. Try again in 15 minutes.' } }));

auth.post('/register', async (req, res) => {
  const name = clean(req.body?.name);
  const email = clean(req.body?.email).toLowerCase();
  const password = req.body?.password;

  if (!name) return res.status(400).json({ error: 'Name is required.' });
  if (!/^\S+@\S+\.\S+$/.test(email)) return res.status(400).json({ error: 'Enter a valid email.' });
  if (typeof password !== 'string' || password.length < 8 || Buffer.byteLength(password) > 72)
    return res.status(400).json({ error: 'Password must be 8 to 72 characters.' });

  try {
    const { rows } = await pool.query(
      'INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING id, name, email',
      [name, email, await bcrypt.hash(password, 12)],
    );
    res.status(201).json({ token: signToken(rows[0].id), user: publicUser(rows[0]) });
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'That email is already registered.' });
    throw err;
  }
});

auth.post('/login', async (req, res) => {
  const email = clean(req.body?.email).toLowerCase();
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  const { rows } = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
  const matches = await bcrypt.compare(password, rows[0]?.password_hash ?? dummyHash);
  if (!rows[0] || !matches) return res.status(401).json({ error: 'Wrong email or password.' });

  res.json({ token: signToken(rows[0].id), user: publicUser(rows[0]) });
});

export function requireAuth(req, res, next) {
  const [type, token] = (req.headers.authorization || '').split(' ');
  try {
    if (type !== 'Bearer') throw new Error('No token');
    req.userId = jwt.verify(token, secret, { algorithms: ['HS256'] }).sub;
  } catch {
    return res.status(401).json({ error: 'Please log in.' });
  }
  next();
}
