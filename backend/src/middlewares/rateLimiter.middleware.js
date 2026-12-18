const rateLimit = require('express-rate-limit');
const { RedisStore } = require('rate-limit-redis');
const { redisClient, keys } = require('../config/redis');

/**
 * Factory so different routes can have different limits while sharing
 * the same Redis-backed store (required for correctness across multiple
 * EC2/PM2 instances behind the load balancer).
 */
const createRateLimiter = ({ windowMs, max, prefix = 'default' }) =>
  rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    store: new RedisStore({
      sendCommand: (...args) => redisClient.call(...args),
      prefix: `${keys.rateLimit(prefix)}:`,
    }),
    message: {
      success: false,
      statusCode: 429,
      message: 'Too many requests, please try again later.',
    },
  });

// General API limiter — applied globally
const apiLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 300, prefix: 'api' });

// Stricter limiter for auth endpoints (brute-force protection)
const authLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 20, prefix: 'auth' });

// AI review endpoint — expensive, so tightly limited per user
const aiLimiter = createRateLimiter({ windowMs: 60 * 60 * 1000, max: 30, prefix: 'ai' });

module.exports = { createRateLimiter, apiLimiter, authLimiter, aiLimiter };
