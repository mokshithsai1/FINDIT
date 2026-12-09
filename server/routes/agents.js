import express from 'express';
import { store, addAgentLog, resetStore } from '../data/store.js';
import { isGeminiConfigured } from '../agents/geminiClient.js';
import { runImageAnalysisAgent } from '../agents/imageAnalysisAgent.js';
import { orchestrateSimulatedFailureTest } from '../agents/orchestrator.js';

const router = express.Router();

// GET /api/agents/activity — Fetch agent logs, workflow runs, notifications, and AI engine status
router.get('/activity', (req, res) => {
  res.json({
    logs: store.agentLogs,
    workflows: store.workflows,
    notifications: store.notifications,
    geminiEnabled: isGeminiConfigured(),
    engine: isGeminiConfigured()
      ? 'Google Gemini API (gemini-3.5-flash-lite)'
      : 'Heuristic Fallback Matcher (Gemini Unavailable)',
  });
});

// POST /api/agents/analyze — Agent 1 standalone endpoint for image + description analysis
router.post('/analyze', async (req, res) => {
  try {
    const { imageUrl, description, title, category, color, brand, location } =
      req.body || {};

    if (!imageUrl && !description && !title) {
      return res.status(400).json({
        error: 'Provide an uploaded image or item description to analyze.',
      });
    }

    const analysis = await runImageAnalysisAgent(
      {
        id: 'AD-HOC',
        imageUrl: imageUrl || '',
        description: description || '',
        title: title || '',
        category: category || '',
        color: color || '',
        brand: brand || '',
        location: location || '',
      },
      addAgentLog
    );

    res.json({ analysis, agentLogs: store.agentLogs });
  } catch (error) {
    res.status(500).json({ error: 'Failed to analyze item attributes.' });
  }
});

// POST /api/agents/notifications/read — Mark notification(s) as read
router.post('/notifications/read', (req, res) => {
  const { id, all } = req.body || {};
  if (all) {
    store.notifications.forEach((n) => {
      n.read = true;
    });
  } else if (id) {
    const target = store.notifications.find((n) => n.id === id);
    if (target) target.read = true;
  }
  res.json({ notifications: store.notifications });
});

// POST /api/agents/test-failure — Verify failed agent state handling without crashing
router.post('/test-failure', async (req, res) => {
  const { run } = await orchestrateSimulatedFailureTest({
    store,
    addLog: addAgentLog,
  });
  res.json({
    workflowRun: run,
    workflows: store.workflows,
    agentLogs: store.agentLogs,
  });
});

// POST /api/agents/reset — Restore sample demo data
router.post('/reset', (req, res) => {
  const fresh = resetStore();
  res.json({
    items: fresh.items,
    matches: fresh.matches,
    agentLogs: fresh.agentLogs,
    notifications: fresh.notifications,
    workflows: fresh.workflows,
  });
});

export default router;
