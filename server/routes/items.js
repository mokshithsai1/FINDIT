import crypto from 'node:crypto';
import express from 'express';
import { store, addAgentLog } from '../data/store.js';
import { orchestrateReportWorkflow } from '../agents/orchestrator.js';

const router = express.Router();

function generateReportId(type) {
  const prefix = type === 'lost' ? 'RPT-L' : 'RPT-F';
  const suffix = crypto.randomUUID().slice(0, 6).toUpperCase();
  return `${prefix}-${suffix}`;
}

// GET /api/items — List all lost and found items (supports ?type=lost|found&category=...&q=...)
router.get('/', (req, res) => {
  const { type, category, q } = req.query;
  let results = [...store.items];

  if (type && type !== 'all') {
    results = results.filter((item) => item.type === type);
  }
  if (category && category !== 'all') {
    results = results.filter((item) => item.category === category);
  }
  if (q && q.trim() !== '') {
    const query = q.toLowerCase().trim();
    results = results.filter(
      (item) =>
        item.id.toLowerCase().includes(query) ||
        item.title.toLowerCase().includes(query) ||
        item.description.toLowerCase().includes(query) ||
        (item.brand || '').toLowerCase().includes(query) ||
        item.location.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query)
    );
  }

  results.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.json({ items: results });
});

// POST /api/items — Report a new lost or found item & run the 5-agent orchestrator
router.post('/', async (req, res) => {
  try {
    const {
      id,
      type,
      title,
      category,
      color,
      brand,
      location,
      date,
      time,
      description,
      reporterName,
      reporterEmail,
      imageUrl,
    } = req.body || {};

    if (
      !type ||
      !['lost', 'found'].includes(type) ||
      !title?.trim() ||
      !category?.trim() ||
      !description?.trim() ||
      !color?.trim() ||
      !location?.trim() ||
      !date?.trim() ||
      !time?.trim()
    ) {
      return res.status(400).json({
        error:
          'Please complete all required fields: item name, category, description, colour, campus location, date, and approximate time.',
      });
    }

    const newItem = {
      id: id && String(id).trim() ? String(id).trim() : generateReportId(type),
      type, // 'lost' | 'found'
      title: title.trim(),
      category: category.trim(),
      color: color.trim(),
      brand: (brand || '').trim(),
      location: location.trim(),
      date: date.trim(),
      time: time.trim(),
      description: description.trim(),
      reporterName: (reporterName || 'Campus Student').trim(),
      reporterEmail: (reporterEmail || '').trim(),
      imageUrl: imageUrl || '',
      status: 'open',
      createdAt: new Date().toISOString(),
    };

    store.items.unshift(newItem);

    addAgentLog({
      agent: 'Intake Agent',
      action: `${type === 'lost' ? 'Lost' : 'Found'} Item Logged (${newItem.id})`,
      detail: `Indexed "${newItem.title}" (${newItem.category}) at ${newItem.location}.`,
      status: 'info',
    });

    const { run, createdMatches } = await orchestrateReportWorkflow({
      store,
      newItem,
      addLog: addAgentLog,
    });

    res.status(201).json({
      item: newItem,
      newMatches: createdMatches,
      matches: store.matches,
      agentLogs: store.agentLogs,
      notifications: store.notifications,
      workflows: store.workflows,
      workflowRun: run,
    });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to create report.' });
  }
});

// PATCH /api/items/:id — Update item status (e.g., mark as recovered)
router.patch('/:id', (req, res) => {
  const item = store.items.find((i) => i.id === req.params.id);
  if (!item) {
    return res.status(404).json({ error: 'Item not found.' });
  }

  const { status } = req.body || {};
  if (status) {
    item.status = status;
    if (status === 'recovered') {
      addAgentLog({
        agent: 'Recovery Coordinator Agent',
        action: 'Item Recovered',
        detail: `Marked "${item.title}" as recovered.`,
        status: 'success',
      });
    }
  }

  res.json({ item, agentLogs: store.agentLogs });
});

// DELETE /api/items/:id — Remove an item report
router.delete('/:id', (req, res) => {
  const idx = store.items.findIndex((i) => i.id === req.params.id);
  if (idx === -1) {
    return res.status(404).json({ error: 'Item not found.' });
  }

  const [removed] = store.items.splice(idx, 1);
  store.matches = store.matches.filter(
    (m) => m.lostItemId !== removed.id && m.foundItemId !== removed.id
  );

  addAgentLog({
    agent: 'Intake Agent',
    action: 'Report Removed',
    detail: `Deleted report "${removed.title}".`,
    status: 'info',
  });

  res.json({
    deletedId: removed.id,
    matches: store.matches,
    agentLogs: store.agentLogs,
  });
});

export default router;
