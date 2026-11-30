import express from 'express';
import http from 'http';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { config } from './config/index.js';
import apiRouter from './routes/index.js';
import { errorHandler } from './middleware/errorHandler.js';
import { initSocketService } from './services/socketService.js';
import { testDatabaseConnection } from './services/prisma.js';

const app = express();
const server = http.createServer(app);

// Initialize Socket.io real-time engine
const io = initSocketService(server);

// Middleware
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json({ limit: '20mb' }));
app.use(express.urlencoded({ extended: true, limit: '20mb' }));

// Serve static uploaded 2D layout maps
const uploadsPath = path.resolve(process.cwd(), 'uploads');
app.use('/uploads', express.static(uploadsPath));

// Healthcheck
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    service: '2D-Map-to-3D Real Estate Plot Engine',
    version: '1.0.0'
  });
});

// Mount Central API Routes
app.use('/api', apiRouter);

// Serve frontend client build if available
const frontendDistPath = path.resolve(process.cwd(), '../frontend/dist');
if (fs.existsSync(frontendDistPath)) {
  app.use(express.static(frontendDistPath));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/uploads') || req.path.startsWith('/health')) {
      return next();
    }
    res.sendFile(path.join(frontendDistPath, 'index.html'));
  });
}

// Global Error Handler
app.use(errorHandler);

// Start Server
server.listen(config.port, async () => {
  console.log(`
╔════════════════════════════════════════════════════════════════════════╗
║   🏛️  2D-Map-to-3D AI REAL ESTATE PLOT VISUALIZATION PLATFORM        ║
║   🚀 Backend API & Real-Time Engine Started                            ║
╚════════════════════════════════════════════════════════════════════════╝
  📍 Server running on:    http://localhost:${config.port}
  📡 WebSocket Server:     ws://localhost:${config.port}
  📚 Health Endpoint:      http://localhost:${config.port}/health
  🌐 Public Site API:      http://localhost:${config.port}/api/public/sites/:slug
  💬 AI Advisor Endpoint:  http://localhost:${config.port}/api/public/sites/:slug/ai-advisor
  📅 Visit Booking:        http://localhost:${config.port}/api/public/leads/book-visit
  📲 WhatsApp Webhooks:    http://localhost:${config.port}/api/webhooks/whatsapp
  🔐 Admin & Auth:         http://localhost:${config.port}/api/auth/login
  📁 Map Uploads:          http://localhost:${config.port}/uploads
`);

  await testDatabaseConnection();
});

// Process error safety
process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception thrown:', error);
});

export { app, server, io };
