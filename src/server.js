import app from './app.js';
import env from './config/env.js';
import pool from './db/pool.js';

const server = app.listen(env.port, () => {
  console.log(`AgriSense AI API running on http://localhost:${env.port} (${env.nodeEnv})`);
});

async function shutdown(signal) {
  console.log(`\nReceived ${signal}. Shutting down gracefully...`);
  server.close(async () => {
    try {
      await pool.end();
      console.log('PostgreSQL pool closed.');
      process.exit(0);
    } catch (err) {
      console.error('Error closing PostgreSQL pool:', err);
      process.exit(1);
    }
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
