import Redis from 'ioredis';

const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';

export const createRedisClient = () => {
  const client = new Redis(redisUrl, {
    maxRetriesPerRequest: null, // Required by BullMQ
  });

  client.on('error', (err) => {
    console.error('Redis connection error:', err.message);
  });

  return client;
};

export const redisConnection = createRedisClient();

redisConnection.on('connect', () => {
  console.log('Redis connected');
});
