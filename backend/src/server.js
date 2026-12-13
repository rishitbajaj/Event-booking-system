require('dotenv').config();
const path = require('path');
const mongoose = require('mongoose');
const { createApp } = require('./app');

const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/event-booking';

// In production the API also serves the built React app (single-service deploy).
const CLIENT_DIR =
  process.env.CLIENT_DIST_DIR ||
  (process.env.NODE_ENV === 'production' ? path.resolve(__dirname, '../../frontend/dist') : undefined);

/** Entry point: connect to MongoDB, then start the HTTP server. */
async function start() {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET environment variable is required');
  }
  await mongoose.connect(MONGO_URI);
  console.log('Connected to MongoDB');
  createApp({ clientDir: CLIENT_DIR }).listen(PORT, () => console.log(`API listening on http://localhost:${PORT}`));
}

start().catch((err) => {
  console.error('Failed to start server:', err.message);
  process.exit(1);
});
