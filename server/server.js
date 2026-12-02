import 'express-async-errors';
import 'dotenv/config';
import 'express-async-errors';
import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import connectDB from './config/db.js';

import authRoutes from './routes/authRoutes.js';
import productRoutes from './routes/productRoutes.js';
import categoryRoutes from './routes/categoryRoutes.js';
import supplierRoutes from './routes/supplierRoutes.js';
import batchRoutes from './routes/batchRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import alertRoutes from './routes/alertRoutes.js';

// 🚨 नए राउट्स
import stockRoutes from './routes/stockRoutes.js';
import activityRoutes from './routes/activityRoutes.js';

import { errorHandler } from './middleware/error.js';
import { startExpiryJob } from './utils/expiryChecker.js';

const app = express();

// CLIENT_URL can hold several comma-separated origins
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim().replace(/\/+$/, ''))
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, cb) => {
      if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
      return cb(new Error(`CORS blocked: ${origin}`));
    },
    credentials: true,
  })
);
app.use(express.json());
app.use(morgan('dev'));

// Make sure DB is connected before any route runs (needed for serverless)
app.use(async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (err) {
    res.status(500).json({ message: 'Database connection failed' });
  }
});

app.get('/', (_, res) => res.json({ ok: true, service: 'inventory-api' }));
app.get('/api/health', (_, res) => res.json({ ok: true }));
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/suppliers', supplierRoutes);
app.use('/api/batches', batchRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/alerts', alertRoutes);

// 🚨 नए राउट्स को जोड़ना
app.use('/api/stock', stockRoutes);
app.use('/api/activity', activityRoutes);

app.use(errorHandler);

// Local / traditional server: listen + cron. On Vercel the app is exported instead.
if (!process.env.VERCEL) {
  const PORT = process.env.PORT || 5000;
  connectDB()
    .then(() => {
      app.listen(PORT, () => console.log(`🚀 Server on http://localhost:${PORT}`));
      startExpiryJob();
    })
    .catch(() => process.exit(1));
}

export default app;
