import { Router } from 'express';
import pool from '../db/pool.js';

const router = Router();

router.get('/', async (_req, res) => {
  try {
    const result = await pool.query('SELECT NOW() AS db_time');
    return res.status(200).json({
      success: true,
      status: 'ok',
      service: 'AgriSense AI REST API',
      database: 'connected',
      db_time: result.rows[0].db_time,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    return res.status(503).json({
      success: false,
      status: 'error',
      service: 'AgriSense AI REST API',
      database: 'disconnected',
      message: err.message,
      timestamp: new Date().toISOString(),
    });
  }
});

export default router;
