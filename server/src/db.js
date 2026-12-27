import pg from 'pg';

if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is missing from server/.env');

export const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
pool.on('error', (err) => console.error('Database connection error:', err.message));
