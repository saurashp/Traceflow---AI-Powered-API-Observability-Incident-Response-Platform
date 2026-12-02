import { Queue } from 'bullmq';
import { redisConnection } from '../config/redis.js';

export const logQueue = new Queue('api-logs', {
  connection: redisConnection,
  defaultJobOptions: {
    removeOnComplete: true,
    removeOnFail: 100,
  },
});

