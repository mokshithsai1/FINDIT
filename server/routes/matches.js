import express from 'express';
import { store, addAgentLog } from '../data/store.js';
import {
  orchestrateManualRecovery,
  orchestrateOwnershipClaim,
  orchestrateScanWorkflow,
} from '../agents/orchestrator.js';

const router = express.Router();

// GET /api/matches — Return all matches sorted by confidence (never exposes private secrets)
router.get('/', (req, res) => {
  const sorted = [...store.matches].sort((a, b) => b.confidence - a.confidence);
  res.json({ matches: sorted });
});

// POST /api/matches/run — Trigger the 5-agent orchestrator manually
router.post('/run', async (req, res) => {
  try {
    const { createdMatches, updatedMatches, mode, run } =
      await orchestrateScanWorkflow({
        store,
        addLog: addAgentLog,
      });

    res.json({
      createdMatches,
      updatedMatches,
      matches: store.matches,
      items: store.items,
      agentLogs: store.agentLogs,
      notifications: store.notifications,
      workflows: store.workflows,
      workflowRun: run,
      mode,
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to run AI matching workflow.' });
  }
});

// POST /api/matches/:id/verify — Submit claimant answers for Agent 3 evaluation
router.post('/:id/verify', async (req, res) => {
  try {
    const match = store.matches.find((m) => m.id === req.params.id);
    if (!match) {
      return res.status(404).json({ error: 'Match not found.' });
    }

    const { answers } = req.body || {};
    if (!Array.isArray(answers) || answers.length === 0) {
      return res.status(400).json({
        error: 'Please answer the ownership verification questions.',
      });
    }

    const hasAtLeastOneAnswer = answers.some(
      (a) => a && typeof a.answer === 'string' && a.answer.trim() !== ''
    );
    if (!hasAtLeastOneAnswer) {
      return res.status(400).json({
        error: 'Please provide at least one non-empty verification answer.',
      });
    }

    const lostItem = store.items.find((i) => i.id === match.lostItemId);
    const foundItem = store.items.find((i) => i.id === match.foundItemId);

    const { evaluation, run } = await orchestrateOwnershipClaim({
      store,
      match,
      lostItem,
      foundItem,
      answers,
      addLog: addAgentLog,
    });

    res.json({
      match,
      evaluation,
      items: store.items,
      matches: store.matches,
      agentLogs: store.agentLogs,
      notifications: store.notifications,
      workflows: store.workflows,
      workflowRun: run,
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to evaluate ownership answers.' });
  }
});

// PATCH /api/matches/:id — Manual confirmation ('confirmed') or dismissal ('dismissed')
router.patch('/:id', async (req, res) => {
  try {
    const match = store.matches.find((m) => m.id === req.params.id);
    if (!match) {
      return res.status(404).json({ error: 'Match not found.' });
    }

    const { status } = req.body || {};
    if (!['confirmed', 'dismissed'].includes(status)) {
      return res.status(400).json({ error: 'Invalid match status.' });
    }

    const lostItem = store.items.find((i) => i.id === match.lostItemId);
    const foundItem = store.items.find((i) => i.id === match.foundItemId);

    const { run, coordResult } = await orchestrateManualRecovery({
      store,
      match,
      lostItem,
      foundItem,
      status,
      addLog: addAgentLog,
    });

    res.json({
      match,
      coordResult,
      items: store.items,
      matches: store.matches,
      agentLogs: store.agentLogs,
      notifications: store.notifications,
      workflows: store.workflows,
      workflowRun: run,
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update match verification.' });
  }
});

export default router;
