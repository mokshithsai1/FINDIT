import { useMemo, useState } from 'react';
import { Bot, Sparkles } from 'lucide-react';
import MatchCard from '../components/MatchCard';
import { EmptyState } from '../components/StateFeedback';

export default function AIMatches({
  items,
  matches,
  geminiEnabled,
  isScanning,
  onRunScan,
  onVerifyAnswers,
  onConfirmMatch,
  onDismissMatch,
}) {
  const [filter, setFilter] = useState('all'); // all | pending | confirmed | dismissed

  const itemMap = useMemo(
    () => new Map(items.map((item) => [item.id, item])),
    [items]
  );

  const visibleMatches = useMemo(() => {
    const valid = matches.filter((m) => {
      if (!itemMap.has(m.lostItemId) || !itemMap.has(m.foundItemId)) {
        return false;
      }
      if (filter !== 'all' && m.status !== filter) return false;
      return true;
    });

    const statusOrder = { pending: 0, confirmed: 1, dismissed: 2 };
    return [...valid].sort((a, b) => {
      if (filter === 'all' && statusOrder[a.status] !== statusOrder[b.status]) {
        return statusOrder[a.status] - statusOrder[b.status];
      }
      return b.confidence - a.confidence;
    });
  }, [matches, itemMap, filter]);

  const pendingMatches = matches.filter((m) => m.status === 'pending');

  return (
    <div className="space-y-5">
      {/* Weighted Engine Info Banner */}
      <div className="rounded-2xl border border-blue-100 bg-gradient-to-r from-blue-50 to-white p-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white">
              <Bot className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Top Potential Matches — Weighted AI Scoring
              </h2>
              <p className="mt-0.5 text-xs text-slate-600">
                Scores combine{' '}
                <span className="font-semibold text-blue-700">
                  Visual Similarity (40%)
                </span>
                ,{' '}
                <span className="font-semibold text-blue-700">
                  Description (30%)
                </span>
                ,{' '}
                <span className="font-semibold text-blue-700">
                  Location (20%)
                </span>
                , and{' '}
                <span className="font-semibold text-blue-700">Time (10%)</span>
                .{' '}
                {geminiEnabled
                  ? 'Powered by Google Gemini API on the backend.'
                  : 'Running in Demo / Heuristic Fallback mode.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onRunScan}
            disabled={isScanning}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-blue-700 disabled:opacity-60 cursor-pointer"
          >
            <Sparkles
              className={`h-4 w-4 ${isScanning ? 'animate-pulse' : ''}`}
            />
            {isScanning ? 'Analyzing Reports...' : 'Run AI Match Engine'}
          </button>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-blue-100 bg-white p-4 shadow-xs">
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'all', label: `All (${matches.length})` },
            {
              id: 'pending',
              label: `Pending Verification (${pendingMatches.length})`,
            },
            {
              id: 'confirmed',
              label: `Verified (${
                matches.filter((m) => m.status === 'confirmed').length
              })`,
            },
            {
              id: 'dismissed',
              label: `Dismissed (${
                matches.filter((m) => m.status === 'dismissed').length
              })`,
            },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                filter === tab.id
                  ? 'bg-blue-600 text-white'
                  : 'bg-blue-50 text-blue-700 hover:bg-blue-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <span className="text-xs font-medium text-slate-500">
          Sorted by highest match score
        </span>
      </div>

      {/* Matches List */}
      {visibleMatches.length === 0 ? (
        <EmptyState
          icon={Sparkles}
          title="No matches in this view"
          description="Click 'Run AI Match Engine' to analyze active lost and found reports."
          actionLabel="Run AI Match Engine"
          onAction={onRunScan}
        />
      ) : (
        <div className="space-y-4">
          {visibleMatches.map((match, idx) => (
            <MatchCard
              key={match.id}
              match={match}
              rank={match.status === 'pending' ? idx + 1 : undefined}
              lostItem={itemMap.get(match.lostItemId)}
              foundItem={itemMap.get(match.foundItemId)}
              onVerifyAnswers={onVerifyAnswers}
              onConfirm={onConfirmMatch}
              onDismiss={onDismissMatch}
            />
          ))}
        </div>
      )}
    </div>
  );
}
