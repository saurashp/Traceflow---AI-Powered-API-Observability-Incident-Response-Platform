import 'dotenv/config';
import http from 'http';
import express from 'express';
import cors from 'cors';
import { Server } from 'socket.io';
import { connectDB } from '../config/db.js';
import { createRedisClient } from '../config/redis.js';
import ingestRoutes from '../routes/ingest.js';
import incidentRoutes from '../routes/incidents.js';
import analyticsRoutes from '../routes/analytics.js';

const app = express();
const server = http.createServer(app);
const PORT = process.env.PORT || 5000;

const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
});

app.use(cors());
app.use(express.json());

app.use('/api/v1/ingest', ingestRoutes);
app.use('/api/v1/incidents', incidentRoutes);
app.use('/api/v1/analytics', analyticsRoutes);

app.get('/', (req, res) => {
  res.json({
    service: 'TraceFlow API',
    status: 'running',
    health: '/health',
    endpoints: ['/api/v1/ingest', '/api/v1/incidents', '/api/v1/analytics/overview'],
  });
});

app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'traceflow-backend' });
});

io.on('connection', (socket) => {
  console.log(`Socket connected: ${socket.id}`);

  socket.on('join_project', (projectId) => {
    if (projectId) {
      socket.join(String(projectId));
    }
  });

  socket.on('disconnect', () => {
    console.log(`Socket disconnected: ${socket.id}`);
  });
});

// Subscribe to Redis Pub/Sub events from background workers
const redisSubscriber = createRedisClient();
const EVENTS_CHANNEL = 'traceflow:events';

redisSubscriber.subscribe(EVENTS_CHANNEL, (err) => {
  if (err) {
    console.error('Failed to subscribe to Redis channel:', err.message);
  } else {
    console.log(`Subscribed to Redis Pub/Sub channel: ${EVENTS_CHANNEL}`);
  }
});

redisSubscriber.on('message', (channel, message) => {
  if (channel !== EVENTS_CHANNEL) return;
  try {
    const event = JSON.parse(message);
    io.emit(event.type, event.data);
  } catch (err) {
    console.error('Failed to parse Redis Pub/Sub message:', err.message);
  }
});

connectDB().then(() => {
  if (process.env.RUN_EMBEDDED_WORKER === 'true' || process.env.NODE_ENV === 'production') {
    import('../workers/logWorker.js');
  }
  server.listen(PORT, () => {
    console.log(`TraceFlow backend running on port ${PORT}`);
  });
});
