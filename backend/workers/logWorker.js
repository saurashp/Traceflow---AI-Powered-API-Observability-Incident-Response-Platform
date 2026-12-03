import 'dotenv/config';
import { Worker } from 'bullmq';
import crypto from 'crypto';
import { connectDB } from '../config/db.js';
import { redisConnection, createRedisClient } from '../config/redis.js';
import { ApiLog } from '../models/ApiLog.js';
import { Incident } from '../models/Incident.js';

connectDB();

const redisPublisher = createRedisClient();
const EVENTS_CHANNEL = 'traceflow:events';

const generateErrorHash = (projectId, method, endpoint, errorMessage) => {
  return crypto
    .createHash('sha256')
    .update(`${projectId}:${method}:${endpoint}:${errorMessage}`)
    .digest('hex');
};

export const logWorker = new Worker(
  'api-logs',
  async (job) => {
    const {
      projectId,
      method,
      endpoint,
      statusCode,
      responseTimeMs,
      errorMessage,
      errorStack,
      requestPayload,
      timestamp,
    } = job.data;

    const savedLog = await ApiLog.create({
      projectId,
      method,
      endpoint,
      statusCode,
      responseTimeMs,
      errorStack,
      requestPayload,
      timestamp,
    });

    console.log(`[Worker] Saved log: ${method} ${endpoint} (${statusCode}) - ${responseTimeMs}ms`);

    await redisPublisher.publish(
      EVENTS_CHANNEL,
      JSON.stringify({
        type: 'new_log',
        projectId: String(projectId),
        data: savedLog,
      })
    );

    if (statusCode >= 500) {
      const msg = errorMessage || `HTTP ${statusCode} Internal Server Error`;
      const errorHash = generateErrorHash(projectId, method, endpoint, msg);

      const incident = await Incident.findOneAndUpdate(
        { projectId, errorHash },
        {
          $setOnInsert: {
            projectId,
            errorHash,
            endpoint,
            method,
            statusCode,
            errorMessage: msg,
            stackTrace: errorStack,
            status: 'open',
          },
          $inc: { occurrenceCount: 1 },
          $set: { lastSeenAt: new Date() },
        },
        { upsert: true, new: true }
      );

      await redisPublisher.publish(
        EVENTS_CHANNEL,
        JSON.stringify({
          type: 'incident_update',
          projectId: String(projectId),
          data: incident,
        })
      );
    }
  },
  { connection: redisConnection }
);

logWorker.on('failed', (job, err) => {
  console.error(`Job ${job?.id} failed:`, err.message);
});
