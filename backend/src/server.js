/**
 * Main Server
 * Express server with MongoDB integration
 */

import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { connectDatabase, closeDatabase } from './config/database.js';
import workflowRoutes from './routes/workflow.routes.js';
import executionRoutes from './routes/execution.routes.js';
import nodesRoutes from './routes/nodes.routes.js';
import batchRoutes from './routes/batch.routes.js';

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3004;

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Request logging
app.use((req, res, next) => {
  console.log(`${req.method} ${req.path}`);
  next();
});

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'Flow Template Backend',
    port: PORT,
    timestamp: new Date().toISOString()
  });
});

// API Routes
app.use('/api/workflows', workflowRoutes);
app.use('/api/execute', executionRoutes);
app.use('/api/nodes', nodesRoutes);
app.use('/api/batch', batchRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: 'Endpoint not found',
    path: req.path
  });
});

// Error handler
app.use((error, req, res, next) => {
  console.error('Server error:', error);
  res.status(500).json({
    success: false,
    error: error.message || 'Internal server error'
  });
});

// Start server
async function startServer() {
  try {
    // Connect to MongoDB
    await connectDatabase();

    // Start Express server
    app.listen(PORT, () => {
      console.log(`\n╔═══════════════════════════════════════════════════════╗`);
      console.log(`║  🚀 Flow Template Backend Server                      ║`);
      console.log(`╠═══════════════════════════════════════════════════════╣`);
      console.log(`║  Port:        ${PORT}                                    ║`);
      console.log(`║  MongoDB:     localhost:27017                         ║`);
      console.log(`║  Database:    flow_builder_v1                         ║`);
      console.log(`║  Health:      http://localhost:${PORT}/health          ║`);
      console.log(`╚═══════════════════════════════════════════════════════╝\n`);
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
}

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('\n🛑 Shutting down gracefully...');
  await closeDatabase();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('\n🛑 Shutting down gracefully...');
  await closeDatabase();
  process.exit(0);
});

// Start the server
startServer();
