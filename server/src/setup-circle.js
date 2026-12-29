import { readFile } from 'node:fs/promises';
import { pool } from './db.js';

await pool.query(await readFile(new URL('./schema-circle.sql', import.meta.url), 'utf8'));
console.log('Family circle table is ready.');
await pool.end();
