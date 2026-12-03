
import cors from 'cors';
import express from 'express';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import { requestLogger } from './middleware/requestLogger.js';

import donationRoutes from './routes/donationRoutes.js';
import assistanceRequestRoutes from './routes/assistanceRequestRoute.js';
import authRoutes from './routes/authRoutes.js';
import healthRoutes from './routes/healthRoutes.js';
import calamityRoutes from './routes/calamityRoutes.js';
import transactionRoutes from './routes/transactionRoutes.js';

const app = express();

app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true
}));

app.use(express.json());
app.use(requestLogger);

app.use('/api/auth', authRoutes);
app.use('/api/donations', donationRoutes);
app.use('/api/assistance-requests', assistanceRequestRoutes);
app.use('/api/health', healthRoutes);
app.use('/api/calamities', calamityRoutes);
app.use('/api/transactions', transactionRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
