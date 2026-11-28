import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import authRoutes from './routes/authRoutes.js';
import cookieParser from 'cookie-parser';
import purchaseOrderRoutes from './routes/purchaseOrderRoutes.js';
import pdfUploadRoutes from './routes/pdfUploadRoutes.js';
import { requireAuth, verifyOrigin } from './middleware/authMiddleware.js';

export function createApp({ checkDatabase = async () => {
  if (mongoose.connection.readyState !== 1) throw new Error('Database disconnected');
  await mongoose.connection.db.admin().command({ ping: 1 }, { timeoutMS: 3000 });
} } = {}) {
  const app = express();
  app.disable('x-powered-by');
  if (process.env.TRUST_PROXY === '1') {
    app.set('trust proxy', 1);
  }

  app.use(cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    credentials: true,
  }));
  app.use(express.json({ limit: '100kb' }));

  app.get('/health', async (_req, res) => {
    res.set('Cache-Control', 'no-store');
    try {
      await checkDatabase();
      res.json({ status: 'ok', database: 'connected' });
    } catch {
      console.error(JSON.stringify({ timestamp: new Date().toISOString(), message: 'Database health check failed' }));
      res.status(503).json({ status: 'error', database: 'unavailable' });
    }
  });

  app.use('/api', (_req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });
  app.use('/api', cookieParser());
  app.use('/api', (req, res, next) => {
    const publicAuthRoute = req.method === 'POST' && req.path === '/auth/login';
    if (publicAuthRoute) return next();
    return requireAuth(req, res, next);
  });
  app.use('/api', verifyOrigin);
  app.use('/api/auth', authRoutes);
  app.use('/api/uploads', pdfUploadRoutes);
  app.use('/api/purchase-orders', purchaseOrderRoutes);

  app.use((_req, res) => res.status(404).json({ message: 'Route not found' }));
  app.use((error, _req, res, _next) => {
    console.error(JSON.stringify({ timestamp: new Date().toISOString(), message: 'Request failed', errorType: error.name }));
    if (error.name === 'MulterError') {
      const tooLarge = error.code === 'LIMIT_FILE_SIZE';
      return res.status(tooLarge ? 413 : 400).json({
        message: tooLarge
          ? 'PDF files must be 5 MB or smaller.'
          : 'Upload exactly one PDF using the file field.',
      });
    }
    if (error.code === 11000) {
      const pdfConflict =
        error.keyPattern?.['originalPdf.path'] ||
        error.keyValue?.['originalPdf.path'];

      return res.status(409).json({
        message: pdfConflict
          ? 'This PDF is already attached to a purchase order.'
          : 'PO number already exists',
      });
    }
    if (error.name === 'ValidationError') {
      return res.status(400).json({
        message: 'Please correct the invalid fields.',
        fields: Object.keys(error.errors),
        errors: Object.fromEntries(Object.entries(error.errors).map(([field, issue]) => [field, issue.message])),
      });
    }
    if (error.expose) {
      return res.status(error.status).json({
        message: error.message,
        ...(error.fieldErrors ? { fields: error.fields, errors: error.fieldErrors } : {}),
      });
    }
    if (error.status === 400) {
      return res.status(400).json({ message: 'Invalid request.' });
    }
    res.status(500).json({ message: 'Something went wrong. Please try again.' });
  });
  return app;
}
