import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { connectDB } from '../config/db.js';
import ingestRoutes from '../routes/ingest.js';

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

app.use('/api/v1/ingest', ingestRoutes);

app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'traceflow-backend' });
});

connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`TraceFlow backend running on port ${PORT}`);
  });
});
