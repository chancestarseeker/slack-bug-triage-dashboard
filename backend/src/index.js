import express from 'express';
import cors from 'cors';
import { config } from './config.js';
import { getDb, closeDb } from './db/database.js';
import { createSlackApp, startSlackApp, getSlackReceiver } from './slack/bot.js';
import apiRoutes from './api/routes.js';

const app = express();

// Middleware
app.use(cors({
  origin: config.frontendUrl,
  credentials: true,
}));
app.use(express.json());

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// API routes
app.use('/api', apiRoutes);

async function main() {
  // Initialize database
  console.log('📦 Initializing database...');
  await getDb();
  console.log('✅ Database initialized');

  // Initialize Slack app
  const slackApp = createSlackApp();

  // If using HTTP mode (not socket mode), mount Slack receiver
  const receiver = getSlackReceiver();
  if (receiver && receiver.router) {
    app.use('/slack', receiver.router);
  }

  // Start server
  const server = app.listen(config.server.port, async () => {
    console.log(`🚀 Server running on http://localhost:${config.server.port}`);
    console.log(`📊 API available at http://localhost:${config.server.port}/api`);

    // Start Slack app
    await startSlackApp();
  });

  // Graceful shutdown
  process.on('SIGTERM', () => {
    console.log('SIGTERM received. Shutting down gracefully...');
    server.close(() => {
      closeDb();
      process.exit(0);
    });
  });

  process.on('SIGINT', () => {
    console.log('SIGINT received. Shutting down gracefully...');
    server.close(() => {
      closeDb();
      process.exit(0);
    });
  });
}

main().catch(err => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
