import { Redis } from '@upstash/redis';

export const upstashRedis = Redis.fromEnv();

