import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { pool, initDatabase } from './config/database';
import { initMinIO } from './config/minio';
import expensesRouter from './routes/expenses';
import receiptsRouter from './routes/receipts';
import statsRouter from './routes/stats';
import repositoryRouter from './routes/repository';
import materialsRouter from './routes/materials';
import materialsAiRouter from './routes/materials-ai';
import settingsRouter from './routes/settings';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/api/expenses', expensesRouter);
app.use('/api/receipts', receiptsRouter);
app.use('/api/stats', statsRouter);
app.use('/api/repository', repositoryRouter);
app.use('/api/materials', materialsRouter);
app.use('/api/materials-ai', materialsAiRouter);
app.use('/api/settings', settingsRouter);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Building Management API is running' });
});

// Initialize database and MinIO
async function initialize() {
  try {
    // Test database connection
    await pool.query('SELECT NOW()');
    console.log('✅ Database connected');

    // Initialize database tables
    await initDatabase();

    // Initialize MinIO bucket
    await initMinIO();
    console.log('✅ MinIO initialized');

    // Start server
    app.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error('❌ Initialization error:', error);
    process.exit(1);
  }
}

initialize();

