const Redis = require('ioredis');
const env = require('./env');
const logger = require('./logger');

const redisClient = new Redis(env.REDIS_URL, {
  maxRetriesPerRequest: 3,
  retryStrategy(times) {
    const delay = Math.min(times * 100, 3000);
    return delay;
  },
});

redisClient.on('connect', () => logger.info('Redis connected'));
redisClient.on('error', (err) => logger.error(`Redis error: ${err.message}`));

// Namespaced key helpers so cache/session/rate-limit keys never collide
const keys = {
  session: (userId) => `session:${userId}`,
  aiCache: (hash) => `ai:cache:${hash}`,
  repoCache: (userId, repoId) => `repo:${userId}:${repoId}`,
  rateLimit: (identifier) => `rl:${identifier}`,
};

module.exports = { redisClient, keys };
