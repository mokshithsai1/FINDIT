import { useState } from 'react';
import { Bell, CheckCheck, Menu, RotateCcw, Sparkles } from 'lucide-react';

const PAGE_TITLES = {
  dashboard: {
    title: 'Campus Overview',
    subtitle: 'Monitor lost & found reports, AI matches, and item recoveries.',
  },
  'report-lost': {
    title: 'Report Lost Item',
    subtitle: 'Submit details and a photo so FindIt AI can scan for matches.',
  },
  'report-found': {
    title: 'Report Found Item',
    subtitle: 'Log an item you found on campus to reunite it with its owner.',
  },
  browse: {
    title: 'Browse Campus Items',
    subtitle: 'Search and filter all reported lost and found items.',
  },
  matches: {
    title: 'AI Match Suggestions',
    subtitle: 'Review automated matches, ownership verification & handover.',
  },
  activity: {
    title: 'AI Agent Activity',
    subtitle: 'Real-time 5-agent workflow pipeline and execution logs.',
  },
};

export default function Header({
  activeTab,
  onOpenMobileMenu,
  onRunScan,
  onResetDemo,
  onNavigate,
  notifications = [],
  onMarkNotificationsRead,
  isScanning,
  geminiEnabled,
  standaloneDemo = false,
}) {
  const [notifOpen, setNotifOpen] = useState(false);
  const meta = PAGE_TITLES[activeTab] || PAGE_TITLES.dashboard;
  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-blue-100 bg-white/95 px-4 py-3.5 backdrop-blur-sm sm:px-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="rounded-xl border border-blue-100 p-2 text-slate-600 hover:bg-blue-50 hover:text-blue-600 lg:hidden cursor-pointer"
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div>
          <h1 className="text-lg font-bold text-slate-900 sm:text-xl">
            {meta.title}
          </h1>
          <p className="hidden text-xs text-slate-500 sm:block">
            {meta.subtitle}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2.5">
        <span
          className={`hidden items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium md:inline-flex ${
            geminiEnabled
              ? 'border-blue-200 bg-blue-50 text-blue-700'
              : 'border-slate-200 bg-slate-50 text-slate-600'
          }`}
          title="Configure GEMINI_API_KEY in server environment variables"
        >
          <span
            className={`h-2 w-2 rounded-full ${
              geminiEnabled ? 'bg-blue-600' : 'bg-amber-500'
            }`}
          />
          {standaloneDemo
            ? 'Frontend Demo Mode'
            : geminiEnabled
            ? 'Gemini API Connected'
            : 'Heuristic Fallback Mode'}
        </span>

        {/* In-App Notifications Bell */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setNotifOpen((prev) => !prev)}
            className="relative rounded-xl border border-blue-200 bg-white p-2 text-blue-700 transition hover:bg-blue-50 cursor-pointer"
            aria-label="Open match notifications"
          >
            <Bell className="h-4 w-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-blue-600 px-1 text-[10px] font-bold text-white">
                {unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 max-w-[90vw] rounded-2xl border border-blue-100 bg-white p-3 shadow-xl z-50">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <span className="text-xs font-bold uppercase tracking-wide text-slate-700">
                  Notifications ({notifications.length})
                </span>
                {unreadCount > 0 && onMarkNotificationsRead && (
                  <button
                    type="button"
                    onClick={() => onMarkNotificationsRead({ all: true })}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 hover:underline cursor-pointer"
                  >
                    <CheckCheck className="h-3.5 w-3.5" />
                    Mark all read
                  </button>
                )}
              </div>

              <div className="mt-2 max-h-72 space-y-2 overflow-y-auto">
                {notifications.length === 0 ? (
                  <p className="py-6 text-center text-xs text-slate-400">
                    No notifications yet.
                  </p>
                ) : (
                  notifications.slice(0, 8).map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => {
                        onMarkNotificationsRead?.({ id: n.id });
                        onNavigate?.('matches');
                        setNotifOpen(false);
                      }}
                      className={`w-full rounded-xl border p-2.5 text-left transition cursor-pointer ${
                        n.read
                          ? 'border-slate-100 bg-slate-50/50'
                          : 'border-blue-200 bg-blue-50/60'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-900">
                          {n.title}
                        </span>
                        <span className="rounded bg-white px-1.5 py-0.5 text-[10px] font-semibold capitalize text-blue-700 ring-1 ring-blue-100">
                          {n.recipientRole}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] leading-relaxed text-slate-600">
                        {n.message}
                      </p>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onRunScan}
          disabled={isScanning}
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm shadow-blue-200 transition hover:bg-blue-700 disabled:opacity-60 sm:text-sm cursor-pointer"
        >
          <Sparkles className={`h-4 w-4 ${isScanning ? 'animate-pulse' : ''}`} />
          {isScanning ? 'Scanning...' : 'Run AI Match'}
        </button>

        <button
          type="button"
          onClick={onResetDemo}
          title="Reset sample campus data"
          className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-white px-3 py-2 text-xs font-medium text-blue-700 transition hover:bg-blue-50 sm:text-sm cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Reset Demo</span>
        </button>
      </div>
    </header>
  );
}
