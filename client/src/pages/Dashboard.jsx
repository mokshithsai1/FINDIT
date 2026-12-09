import {
  ArrowRight,
  Bell,
  Bot,
  CheckCircle2,
  PackageCheck,
  PackageSearch,
  Sparkles,
} from 'lucide-react';
import StatCard from '../components/StatCard';
import ItemCard from '../components/ItemCard';
import { EmptyState } from '../components/StateFeedback';

export default function Dashboard({
  items,
  matches,
  agentLogs,
  notifications = [],
  onNavigate,
  onSelectItem,
  onMarkRecovered,
  onDeleteItem,
}) {
  const totalLost = items.filter((i) => i.type === 'lost').length;
  const totalFound = items.filter((i) => i.type === 'found').length;
  const potentialMatches = matches.filter((m) => m.status === 'pending').length;
  const recoveredItems = items.filter((i) => i.status === 'recovered').length;

  const recentItems = items.slice(0, 6);
  const recentLogs = agentLogs.slice(0, 4);

  return (
    <div className="space-y-6">
      {/* Statistics Row */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Lost Items"
          value={totalLost}
          subtext="Reported across campus"
          icon={PackageSearch}
          accent="blue"
          onClick={() => onNavigate('browse')}
        />
        <StatCard
          label="Total Found Items"
          value={totalFound}
          subtext="Waiting to be claimed"
          icon={PackageCheck}
          accent="sky"
          onClick={() => onNavigate('browse')}
        />
        <StatCard
          label="Potential Matches"
          value={potentialMatches}
          subtext="Pending AI verification"
          icon={Sparkles}
          accent="indigo"
          onClick={() => onNavigate('matches')}
        />
        <StatCard
          label="Recovered Items"
          value={recoveredItems}
          subtext="Reunited with owners"
          icon={CheckCircle2}
          accent="emerald"
          onClick={() => onNavigate('browse')}
        />
      </section>

      {/* Blue Hero Quick Actions */}
      <section className="rounded-2xl bg-gradient-to-r from-blue-600 to-blue-700 p-6 text-white shadow-sm shadow-blue-200">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
              <Sparkles className="h-3.5 w-3.5" />
              Smart Campus Lost &amp; Found
            </span>
            <h2 className="mt-2.5 text-xl font-bold sm:text-2xl">
              Lost something on campus or found an item?
            </h2>
            <p className="mt-1 max-w-xl text-sm text-blue-100">
              Submit a quick report with a photo and let FindIt AI automatically
              pair lost items with found reports.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => onNavigate('report-lost')}
              className="rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-blue-700 shadow-xs transition hover:bg-blue-50 cursor-pointer"
            >
              + Report Lost Item
            </button>
            <button
              type="button"
              onClick={() => onNavigate('report-found')}
              className="rounded-xl border border-white/30 bg-blue-500/40 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-500/60 cursor-pointer"
            >
              + Report Found Item
            </button>
          </div>
        </div>
      </section>

      {/* Main Content Split: Recent Items + Agent Feed */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900">
              Recent Campus Reports
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('browse')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
            >
              Browse all
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {recentItems.length === 0 ? (
            <EmptyState
              title="No campus reports yet"
              description="Get started by reporting a lost or found item."
              actionLabel="Report Lost Item"
              onAction={() => onNavigate('report-lost')}
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {recentItems.map((item) => (
                <ItemCard
                  key={item.id}
                  item={item}
                  onSelect={onSelectItem}
                  onMarkRecovered={onMarkRecovered}
                  onDelete={onDeleteItem}
                />
              ))}
            </div>
          )}
        </div>

        {/* Notifications & Agent Activity Preview */}
        <div className="space-y-6">
          {/* In-App Match Notifications */}
          <div>
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                Match Notifications
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('matches')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
              >
                Verify matches
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="rounded-2xl border border-blue-100 bg-white p-4 shadow-xs">
              {notifications.length === 0 ? (
                <p className="py-5 text-center text-sm text-slate-500">
                  No match alerts yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {notifications.slice(0, 3).map((n) => (
                    <div
                      key={n.id}
                      className={`rounded-xl border p-3 text-xs ${
                        n.read
                          ? 'border-slate-100 bg-slate-50/60'
                          : 'border-blue-100 bg-blue-50/40'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 font-bold text-slate-800">
                          <Bell className="h-3.5 w-3.5 text-blue-600" />
                          {n.title}
                        </span>
                        <span className="rounded bg-white px-1.5 py-0.5 text-[10px] font-semibold capitalize text-blue-700 ring-1 ring-blue-100">
                          {n.recipientRole}
                        </span>
                      </div>
                      <p className="mt-1 text-slate-600">{n.message}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Agent Activity Preview */}
          <div>
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                AI Agent Activity
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('activity')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
              >
                Live workflow
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="rounded-2xl border border-blue-100 bg-white p-4 shadow-xs">
              {recentLogs.length === 0 ? (
                <p className="py-6 text-center text-sm text-slate-500">
                  No agent activity recorded yet.
                </p>
              ) : (
                <div className="space-y-4">
                  {recentLogs.map((log) => (
                    <div
                      key={log.id}
                      className="flex items-start gap-3 border-b border-slate-100 pb-3 last:border-b-0 last:pb-0"
                    >
                      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                        <Bot className="h-4 w-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-slate-800">
                            {log.action}
                          </span>
                          <span className="text-[11px] text-slate-400">
                            {new Date(log.timestamp).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-slate-600">
                          {log.detail}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
