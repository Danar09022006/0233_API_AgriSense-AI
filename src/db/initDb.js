import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pool from './pool.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export async function initDatabase() {
  const schemaPath = path.join(__dirname, 'schema.sql');
  const sql = await fs.readFile(schemaPath, 'utf-8');
  await pool.query(sql);
}

// Allow running directly via `npm run db:init`
if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  initDatabase()
    .then(() => {
      console.log('Database schema initialized successfully.');
      return pool.end();
    })
    .catch((err) => {
      console.error('Failed to initialize database schema:', err);
      process.exit(1);
    });
}
