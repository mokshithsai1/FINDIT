import { useCallback, useEffect, useRef, useState } from 'react';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import ItemDetailModal from './components/ItemDetailModal';
import { ErrorState, LoadingState } from './components/StateFeedback';

import Dashboard from './pages/Dashboard';
import ReportLost from './pages/ReportLost';
import ReportFound from './pages/ReportFound';
import BrowseItems from './pages/BrowseItems';
import AIMatches from './pages/AIMatches';
import AgentActivity from './pages/AgentActivity';

import { api } from './services/api';
import { BACKEND_ORIGIN } from './config/apiConfig';
import { loadLocalState, saveLocalState } from './utils/storage';
import {
  DEMO_SEED_ITEMS,
  DEMO_SEED_LOGS,
  DEMO_SEED_MATCHES,
  DEMO_SEED_NOTIFICATIONS,
  DEMO_SEED_WORKFLOWS,
  runClientDemoMatcher,
} from './utils/demoFallback';

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [items, setItems] = useState([]);
  const [matches, setMatches] = useState([]);
  const [agentLogs, setAgentLogs] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [workflows, setWorkflows] = useState([]);
  const [geminiEnabled, setGeminiEnabled] = useState(false);
  const [standaloneDemo, setStandaloneDemo] = useState(false);

  const [isLoading, setIsLoading] = useState(true);
  const [isScanning, setIsScanning] = useState(false);
  const [error, setError] = useState('');
  const [banner, setBanner] = useState('');
  const [selectedItem, setSelectedItem] = useState(null);

  const stateSnapshotRef = useRef({
    items: [],
    matches: [],
    agentLogs: [],
    notifications: [],
    workflows: [],
  });

  const persistState = useCallback(
    (
      nextItems,
      nextMatches,
      nextLogs,
      nextNotifications = stateSnapshotRef.current.notifications,
      nextWorkflows = stateSnapshotRef.current.workflows
    ) => {
      setItems(nextItems);
      setMatches(nextMatches);
      setAgentLogs(nextLogs);
      setNotifications(nextNotifications);
      setWorkflows(nextWorkflows);

      stateSnapshotRef.current = {
        items: nextItems,
        matches: nextMatches,
        agentLogs: nextLogs,
        notifications: nextNotifications,
        workflows: nextWorkflows,
      };

      const savedOk = saveLocalState({
        items: nextItems,
        matches: nextMatches,
        agentLogs: nextLogs,
        notifications: nextNotifications,
        workflows: nextWorkflows,
      });
      if (!savedOk) {
        setError(
          'Browser storage is full. Older reports with images may need to be removed to save new photos locally.'
        );
      }
    },
    []
  );

  // Re-sync localStorage snapshot if a serverless instance cold-started and returned 404
  const withSyncRetry = useCallback(async (fn) => {
    try {
      return await fn();
    } catch (err) {
      if (err.status === 404 && stateSnapshotRef.current.items.length > 0) {
        await api.sync(stateSnapshotRef.current);
        return await fn();
      }
      throw err;
    }
  }, []);

  const loadInitialData = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const saved = loadLocalState();
      const serverData = await api.bootstrap();
      setGeminiEnabled(Boolean(serverData.geminiEnabled));

      if (saved && saved.items.length > 0) {
        const snapshot = {
          items: saved.items,
          matches: saved.matches || [],
          agentLogs: saved.agentLogs || [],
          notifications:
            saved.notifications || serverData.notifications || [],
          workflows: saved.workflows || serverData.workflows || [],
        };
        await api.sync(snapshot);
        persistState(
          snapshot.items,
          snapshot.matches,
          snapshot.agentLogs,
          snapshot.notifications,
          snapshot.workflows
        );
      } else {
        persistState(
          serverData.items || [],
          serverData.matches || [],
          serverData.agentLogs || [],
          serverData.notifications || [],
          serverData.workflows || []
        );
      }
      setStandaloneDemo(false);
    } catch (err) {
      // Backend unavailable: keep UI usable via cached/demo state while displaying connection error + Retry
      setStandaloneDemo(true);
      setGeminiEnabled(false);
      const saved = loadLocalState();
      if (saved && saved.items.length > 0) {
        persistState(
          saved.items,
          saved.matches || [],
          saved.agentLogs || [],
          saved.notifications || [],
          saved.workflows || []
        );
      } else {
        persistState(
          DEMO_SEED_ITEMS,
          DEMO_SEED_MATCHES,
          DEMO_SEED_LOGS,
          DEMO_SEED_NOTIFICATIONS,
          DEMO_SEED_WORKFLOWS
        );
      }
      setError(
        `Backend unreachable at ${BACKEND_ORIGIN} (${err.message}). Showing offline demo/cached data — click Retry once the server is awake.`
      );
    } finally {
      setIsLoading(false);
    }
  }, [persistState]);

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  // Real-time polling while a 5-agent workflow is executing
  useEffect(() => {
    const hasActiveWorkflow =
      isScanning || workflows.some((w) => w.overallStatus === 'processing');
    if (!hasActiveWorkflow) return undefined;

    const timer = setInterval(async () => {
      try {
        const activity = await api.getAgentActivity();
        setAgentLogs(activity.logs || []);
        setWorkflows(activity.workflows || []);
        setNotifications(activity.notifications || []);
      } catch {
        // Ignore transient polling errors
      }
    }, 800);

    return () => clearInterval(timer);
  }, [isScanning, workflows]);

  const showBanner = (msg) => {
    setBanner(msg);
    setTimeout(() => setBanner(''), 4500);
  };

  const handleCreateItem = async (payload) => {
    if (standaloneDemo) {
      const newItem = {
        ...payload,
        status: 'open',
        createdAt: new Date().toISOString(),
        aiAnalysis: {
          objectCategory: payload.category,
          mainColour: payload.color,
          brand: payload.brand || 'Not specified',
          distinctiveCharacteristics: [
            payload.color ? `Colour: ${payload.color}` : '',
            payload.brand ? `Brand: ${payload.brand}` : '',
          ].filter(Boolean),
          objectDescription: `${payload.description} (Frontend demo mode)`,
          source: 'heuristic-fallback',
        },
      };
      const nextItems = [newItem, ...items];
      const newMatches = runClientDemoMatcher(nextItems, matches);
      const nextMatches = [...newMatches, ...matches].sort(
        (a, b) => b.confidence - a.confidence
      );
      const nextLogs = [
        {
          id: `log-${Date.now()}`,
          agent: 'Intake Agent',
          action: `${payload.type === 'lost' ? 'Lost' : 'Found'} Item Logged (${newItem.id})`,
          detail: `Saved "${newItem.title}" in localStorage (frontend demo mode).`,
          status: 'info',
          timestamp: new Date().toISOString(),
        },
        ...agentLogs,
      ];
      persistState(nextItems, nextMatches, nextLogs);
      return { item: newItem, newMatches };
    }

    const res = await api.createItem(payload);
    const updatedItems = [res.item, ...items];
    if (res.newMatches?.length > 0) {
      const matchedIds = new Set(
        res.newMatches.flatMap((m) => [m.lostItemId, m.foundItemId])
      );
      updatedItems.forEach((it) => {
        if (matchedIds.has(it.id) && it.status === 'open') {
          it.status = 'matched';
        }
      });
    }
    persistState(
      updatedItems,
      res.matches,
      res.agentLogs,
      res.notifications || notifications,
      res.workflows || workflows
    );
    return res;
  };

  const handleMarkRecovered = async (itemId) => {
    if (standaloneDemo) {
      const nextItems = items.map((it) =>
        it.id === itemId ? { ...it, status: 'recovered' } : it
      );
      persistState(nextItems, matches, agentLogs);
      showBanner('Item marked as recovered!');
      return;
    }
    try {
      const res = await withSyncRetry(() =>
        api.updateItemStatus(itemId, 'recovered')
      );
      const nextItems = items.map((it) =>
        it.id === itemId ? res.item : it
      );
      persistState(nextItems, matches, res.agentLogs);
      showBanner(`Marked "${res.item.title}" as recovered!`);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteItem = async (itemId) => {
    if (standaloneDemo) {
      const nextItems = items.filter((it) => it.id !== itemId);
      const nextMatches = matches.filter(
        (m) => m.lostItemId !== itemId && m.foundItemId !== itemId
      );
      persistState(nextItems, nextMatches, agentLogs);
      showBanner('Report deleted.');
      return;
    }
    try {
      const res = await withSyncRetry(() => api.deleteItem(itemId));
      const nextItems = items.filter((it) => it.id !== itemId);
      persistState(nextItems, res.matches, res.agentLogs);
      showBanner('Report deleted.');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleRunScan = async () => {
    if (standaloneDemo) {
      const newMatches = runClientDemoMatcher(items, matches);
      const nextMatches = [...newMatches, ...matches].sort(
        (a, b) => b.confidence - a.confidence
      );
      persistState(items, nextMatches, agentLogs);
      showBanner(
        newMatches.length > 0
          ? `Demo scan complete: ${newMatches.length} new heuristic match(es) found.`
          : 'Demo scan complete: all reports are up to date.'
      );
      return;
    }
    setIsScanning(true);
    setError('');
    try {
      if (stateSnapshotRef.current.items.length > 0) {
        await api.sync(stateSnapshotRef.current);
      }
      const res = await api.runMatching();
      persistState(
        res.items,
        res.matches,
        res.agentLogs,
        res.notifications || notifications,
        res.workflows || workflows
      );
      const count =
        (res.createdMatches?.length || 0) + (res.updatedMatches?.length || 0);
      const engineLabel =
        res.mode === 'gemini-ai'
          ? 'Google Gemini AI'
          : res.mode === 'mixed'
          ? 'Gemini AI + Heuristic Fallback'
          : 'Demo / Heuristic Fallback';
      showBanner(
        count > 0
          ? `5-agent workflow complete (${engineLabel}): ${count} match(es) analyzed.`
          : `5-agent workflow complete (${engineLabel}): all active reports are up to date.`
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setIsScanning(false);
    }
  };

  const handleVerifyAnswers = async (matchId, answers) => {
    if (standaloneDemo) {
      const answeredCount = answers.filter((a) => a.answer?.trim()).length;
      const score = Math.min(95, 50 + answeredCount * 20);
      const nextMatches = matches.map((m) =>
        m.id === matchId
          ? {
              ...m,
              recoveryStatus: 'awaiting_manual_approval',
              verification: {
                ...(m.verification || {}),
                status: 'awaiting_manual_approval',
                evaluation: {
                  score,
                  passed: score >= 60,
                  summary:
                    'Claimant responses recorded (frontend demo mode). Manual confirmation is required before marking recovered.',
                  evaluatedBy: 'heuristic-fallback',
                },
              },
            }
          : m
      );
      persistState(items, nextMatches, agentLogs);
      showBanner(
        `Ownership verification evaluated (${score}%). Manual confirmation is required before marking recovered.`
      );
      return { evaluation: { score } };
    }
    const res = await withSyncRetry(() =>
      api.verifyMatchAnswers(matchId, answers)
    );
    persistState(
      res.items,
      res.matches,
      res.agentLogs,
      res.notifications || notifications,
      res.workflows || workflows
    );
    showBanner(
      `Ownership verification evaluated (${res.evaluation?.score ?? 0}%). Manual confirmation is required before marking recovered.`
    );
    return res;
  };

  const handleConfirmMatch = async (matchId) => {
    if (standaloneDemo) {
      const target = matches.find((m) => m.id === matchId);
      const nextMatches = matches.map((m) =>
        m.id === matchId
          ? {
              ...m,
              status: 'confirmed',
              recoveryStatus: 'recovered',
              handoverInstructions: {
                status: 'Confirmed — Ready for Handover / Recovered',
                pickupLocation: 'Student Union — Campus Lost & Found Desk',
                hours: 'Mon–Fri, 8:30 AM – 6:00 PM',
                steps: [
                  'Present your Campus Photo ID at the pickup desk.',
                  `Quote Handover Code HND-${matchId.slice(-5).toUpperCase()}.`,
                ],
                handoverCode: `HND-${matchId.slice(-5).toUpperCase()}`,
              },
            }
          : m
      );
      const nextItems = items.map((it) =>
        target && (it.id === target.lostItemId || it.id === target.foundItemId)
          ? { ...it, status: 'recovered' }
          : it
      );
      persistState(nextItems, nextMatches, agentLogs);
      showBanner(
        'Ownership manually confirmed! Handover instructions issued and items marked recovered.'
      );
      return;
    }
    try {
      const res = await withSyncRetry(() =>
        api.updateMatchStatus(matchId, 'confirmed')
      );
      persistState(
        res.items,
        res.matches,
        res.agentLogs,
        res.notifications || notifications,
        res.workflows || workflows
      );
      showBanner(
        'Ownership manually confirmed! Handover instructions issued and items marked recovered.'
      );
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDismissMatch = async (matchId) => {
    if (standaloneDemo) {
      const nextMatches = matches.map((m) =>
        m.id === matchId
          ? { ...m, status: 'dismissed', recoveryStatus: 'dismissed' }
          : m
      );
      persistState(items, nextMatches, agentLogs);
      showBanner('Match suggestion dismissed.');
      return;
    }
    try {
      const res = await withSyncRetry(() =>
        api.updateMatchStatus(matchId, 'dismissed')
      );
      persistState(
        res.items,
        res.matches,
        res.agentLogs,
        res.notifications || notifications,
        res.workflows || workflows
      );
      showBanner('Match suggestion dismissed.');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleMarkNotificationsRead = async (payload) => {
    try {
      const res = await api.markNotificationsRead(payload);
      persistState(items, matches, agentLogs, res.notifications || [], workflows);
    } catch {
      const next = notifications.map((n) =>
        payload.all || n.id === payload.id ? { ...n, read: true } : n
      );
      persistState(items, matches, agentLogs, next, workflows);
    }
  };

  const handleTestWorkflowFailure = async () => {
    try {
      const res = await api.testWorkflowFailure();
      persistState(
        items,
        matches,
        res.agentLogs,
        notifications,
        res.workflows || workflows
      );
      showBanner(
        'Simulated agent failure handled safely without crashing the app.'
      );
    } catch (err) {
      setError(err.message);
    }
  };

  const handleResetDemo = async () => {
    if (standaloneDemo) {
      persistState(
        DEMO_SEED_ITEMS,
        DEMO_SEED_MATCHES,
        DEMO_SEED_LOGS,
        DEMO_SEED_NOTIFICATIONS,
        DEMO_SEED_WORKFLOWS
      );
      showBanner('Sample campus demo data restored.');
      return;
    }
    try {
      const res = await api.resetDemo();
      persistState(
        res.items,
        res.matches,
        res.agentLogs,
        res.notifications || [],
        res.workflows || []
      );
      showBanner('Sample campus demo data restored.');
    } catch (err) {
      setError(err.message);
    }
  };

  const pendingMatchesCount = matches.filter(
    (m) => m.status === 'pending'
  ).length;

  const renderPage = () => {
    if (isLoading) {
      return <LoadingState message="Loading FindIt AI campus dashboard..." />;
    }

    if (error && items.length === 0) {
      return <ErrorState message={error} onRetry={loadInitialData} />;
    }

    switch (activeTab) {
      case 'dashboard':
        return (
          <Dashboard
            items={items}
            matches={matches}
            agentLogs={agentLogs}
            notifications={notifications}
            onNavigate={setActiveTab}
            onSelectItem={setSelectedItem}
            onMarkRecovered={handleMarkRecovered}
            onDeleteItem={handleDeleteItem}
          />
        );
      case 'report-lost':
        return (
          <ReportLost
            onSubmit={handleCreateItem}
            onNavigateToDashboard={() => setActiveTab('dashboard')}
            onNavigateToBrowse={() => setActiveTab('browse')}
          />
        );
      case 'report-found':
        return (
          <ReportFound
            onSubmit={handleCreateItem}
            onNavigateToDashboard={() => setActiveTab('dashboard')}
            onNavigateToBrowse={() => setActiveTab('browse')}
          />
        );
      case 'browse':
        return (
          <BrowseItems
            items={items}
            onSelectItem={setSelectedItem}
            onMarkRecovered={handleMarkRecovered}
            onDeleteItem={handleDeleteItem}
            onNavigate={setActiveTab}
          />
        );
      case 'matches':
        return (
          <AIMatches
            items={items}
            matches={matches}
            geminiEnabled={geminiEnabled}
            isScanning={isScanning}
            onRunScan={handleRunScan}
            onVerifyAnswers={handleVerifyAnswers}
            onConfirmMatch={handleConfirmMatch}
            onDismissMatch={handleDismissMatch}
          />
        );
      case 'activity':
        return (
          <AgentActivity
            agentLogs={agentLogs}
            workflows={workflows}
            geminiEnabled={geminiEnabled}
            isScanning={isScanning}
            onRunScan={handleRunScan}
            onTestFailure={handleTestWorkflowFailure}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        pendingMatchesCount={pendingMatchesCount}
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Header
          activeTab={activeTab}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onRunScan={handleRunScan}
          onResetDemo={handleResetDemo}
          onNavigate={setActiveTab}
          notifications={notifications}
          onMarkNotificationsRead={handleMarkNotificationsRead}
          isScanning={isScanning}
          geminiEnabled={geminiEnabled}
          standaloneDemo={standaloneDemo}
        />

        <main className="flex-1 p-4 sm:p-6">
          {error && items.length > 0 && (
            <div className="mb-4">
              <ErrorState message={error} onRetry={loadInitialData} />
            </div>
          )}

          {banner && (
            <div className="mb-4 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm font-medium text-blue-800 shadow-xs">
              {banner}
            </div>
          )}

          {renderPage()}
        </main>
      </div>

      <ItemDetailModal
        item={selectedItem}
        onClose={() => setSelectedItem(null)}
        onMarkRecovered={handleMarkRecovered}
      />
    </div>
  );
}
