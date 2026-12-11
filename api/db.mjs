import pg from 'pg';
import {readFile} from 'node:fs/promises';

if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL ni sozlang.');
export const db = new pg.Pool({connectionString:process.env.DATABASE_URL});
db.on('error', error => console.error('PostgreSQL:', error.message));

export async function initialize() {
  const sql = await readFile(new URL('./schema.sql', import.meta.url), 'utf8');
  const connection = await db.connect();
  try {
    await connection.query('BEGIN');
    await connection.query('SELECT pg_advisory_xact_lock(76449811)');
    await connection.query(sql);
    await connection.query('COMMIT');
  } catch (error) {
    await connection.query('ROLLBACK');
    throw error;
  } finally {
    connection.release();
  }
}
