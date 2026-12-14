import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';

import healthRoutes from './routes/healthRoutes.js';
import authRoutes from './routes/authRoutes.js';
import plantRoutes from './routes/plantRoutes.js';
import diagnosisRoutes from './routes/diagnosisRoutes.js';
import scheduleRoutes from './routes/scheduleRoutes.js';
import catalogRoutes from './routes/catalogRoutes.js';
import { notFoundHandler, errorHandler } from './middleware/errorMiddleware.js';

const app = express();

app.use(helmet());
app.use(cors());
app.use(morgan('dev'));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

app.get('/', (_req, res) => {
  res.json({
    success: true,
    message: 'AgriSense AI RESTful Web Service',
    health: '/api/health',
  });
});

app.use('/api/health', healthRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/plants', plantRoutes);
app.use('/api/diagnoses', diagnosisRoutes);
app.use('/api/schedules', scheduleRoutes);
app.use('/api/catalog', catalogRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
