import 'dotenv/config';
import cors from 'cors';
import express from 'express';
import { connectDB } from './src/config/db.js';
import authRoutes from './src/routes/auth.routes.js';
import complaintsRoutes from './src/routes/complaints.js';
import uploadRoutes from './src/routes/upload.js';

const app = express();
const PORT = process.env.PORT || 5000;

app.use(
  cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
  })
);
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'FixMyArea API' });
});

app.use('/api/auth', authRoutes);
app.use('/api/complaints/upload', uploadRoutes);
app.use('/api/complaints', complaintsRoutes);

app.use((_req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(err.status || 500).json({
    message: err.message || 'Internal server error',
  });
});

async function startServer() {
  try {
    await connectDB(process.env.MONGO_URI);
    app.listen(PORT, () => {
      console.log(`FixMyArea server running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
}

startServer();
