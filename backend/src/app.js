const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const compression = require('compression');
const mongoSanitize = require('express-mongo-sanitize');
const xss = require('xss-clean');

const env = require('./config/env');
const logger = require('./config/logger');
const routes = require('./routes');
const { apiLimiter } = require('./middlewares/rateLimiter.middleware');
const { errorConverter, errorHandler, notFoundHandler } = require('./middlewares/error.middleware');

const app = express();

app.set('trust proxy', 1); // required behind NGINX/ALB for correct req.ip and secure cookies

// Security headers
app.use(helmet());

// CORS — only the configured client origin, with credentials for refresh-token cookie
app.use(
  cors({
    origin: env.CLIENT_URL,
    credentials: true,
  })
);

// Body/cookie parsing
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));
app.use(cookieParser(env.COOKIE_SECRET));

// Sanitization against NoSQL injection & XSS
app.use(mongoSanitize());
app.use(xss());

// Compression for all responses
app.use(compression());

// HTTP request logging -> morgan piped into winston
app.use(
  morgan('combined', {
    stream: { write: (message) => logger.info(message.trim()) },
  })
);

// Global rate limiting (route-specific limiters override this on sensitive endpoints)
app.use('/api', apiLimiter);

// API routes
app.use('/api/v1', routes);

// 404 + centralized error handling
app.use(notFoundHandler);
app.use(errorConverter);
app.use(errorHandler);

module.exports = app;
