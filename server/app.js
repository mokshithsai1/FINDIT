import 'dotenv/config';
import express from 'express';
import cors from 'cors';

import itemsRouter from './routes/items.js';
import matchesRouter from './routes/matches.js';
import agentsRouter from './routes/agents.js';
import { store } from './data/store.js';
import { isGeminiConfigured } from './agents/geminiClient.js';

const app = express();

// Configure CORS (allows same-origin by default, or comma-separated CLIENT_URL origins)
const allowedOrigins = process.env.CLIENT_URL
  ? process.env.CLIENT_URL.split(',').map((o) => o.trim()).filter(Boolean)
  : null;

app.use(
  cors({
    origin: allowedOrigins && allowedOrigins.length > 0 ? allowedOrigins : true,
    credentials: true,
  })
);

// Support base64 image previews across report submission and /api/sync
app.use(express.json({ limit: '15mb' }));

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    ok: true,
    service: 'FindIt AI Backend',
    geminiEnabled: isGeminiConfigured(),
    environment: process.env.VERCEL ? 'vercel-serverless' : 'node-server',
  });
});

// Bootstrap all public state in one call (privateVerificationSecrets stay strictly server-side)
app.get('/api/bootstrap', (req, res) => {
  res.json({
    items: store.items,
    matches: store.matches,
    agentLogs: store.agentLogs,
    notifications: store.notifications,
    workflows: store.workflows,
    geminiEnabled: isGeminiConfigured(),
  });
});

// Sync frontend localStorage snapshot back to backend memory (handles cold starts / restarts)
app.post('/api/sync', (req, res) => {
  const { items, matches, agentLogs, notifications, workflows } = req.body || {};
  if (Array.isArray(items)) store.items = items;
  if (Array.isArray(matches)) store.matches = matches;
  if (Array.isArray(agentLogs)) store.agentLogs = agentLogs;
  if (Array.isArray(notifications)) store.notifications = notifications;
  if (Array.isArray(workflows)) store.workflows = workflows;
  res.json({ synced: true });
});

app.use('/api/items', itemsRouter);
app.use('/api/matches', matchesRouter);
app.use('/api/agents', agentsRouter);

// Fallback JSON 404 for unknown /api routes
app.use('/api', (req, res) => {
  res.status(404).json({ error: `API route not found: ${req.method} ${req.originalUrl}` });
});

// Global error handler so serverless invocations never crash silently
app.use((err, req, res, _next) => {
  console.error('FindIt AI API error:', err);
  res.status(err.status || 500).json({
    error: err.message || 'Internal server error',
  });
});

export default app;
