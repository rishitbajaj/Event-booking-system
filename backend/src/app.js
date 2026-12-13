const fs = require('fs');
const path = require('path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { rateLimit } = require('express-rate-limit');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');
const authRoutes = require('./routes/authRoutes');
const eventRoutes = require('./routes/eventRoutes');
const bookingRoutes = require('./routes/bookingRoutes');

const FIFTEEN_MINUTES = 15 * 60 * 1000;

/** Limits brute-force attempts against login/register (per client IP). */
function authLimiter({ windowMs = FIFTEEN_MINUTES, max = Number(process.env.AUTH_RATE_LIMIT_MAX) || 20 } = {}) {
  return rateLimit({
    windowMs,
    limit: max,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler: (req, res) => res.status(429).json({ error: 'Too many attempts, please try again later' }),
  });
}

/**
 * Serves a built single-page app from `clientDir` (when it exists), falling
 * back to index.html for client-side routes. Lets API and UI deploy as one service.
 */
function serveClient(app, clientDir) {
  if (!clientDir || !fs.existsSync(path.join(clientDir, 'index.html'))) return;
  app.use(express.static(clientDir));
  app.get(/^(?!\/api\/).*/, (req, res) => res.sendFile(path.join(clientDir, 'index.html')));
}

/**
 * Builds the Express application. Kept separate from server.js so tests can
 * exercise the full HTTP stack without opening a network port.
 *
 * @param {object} [options]
 * @param {{windowMs?: number, max?: number}} [options.authRateLimit] overrides for the auth limiter
 * @param {string} [options.clientDir] directory of a built frontend to serve
 */
function createApp({ authRateLimit, clientDir } = {}) {
  const app = express();

  app.set('trust proxy', 1); // correct client IPs behind Render/Heroku-style proxies
  app.use(helmet());
  app.use(cors({ origin: process.env.CLIENT_ORIGIN || '*' }));
  app.use(express.json({ limit: '10kb' }));

  app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
  app.use('/api/auth', authLimiter(authRateLimit), authRoutes);
  app.use('/api/events', eventRoutes);
  app.use('/api/bookings', bookingRoutes);

  serveClient(app, clientDir);

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}

module.exports = { createApp };
