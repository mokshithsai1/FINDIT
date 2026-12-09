import {
  Activity,
  Bot,
  LayoutDashboard,
  PackageCheck,
  PackageSearch,
  Search,
  Sparkles,
  X,
} from 'lucide-react';

export const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'report-lost', label: 'Report Lost Item', icon: PackageSearch },
  { id: 'report-found', label: 'Report Found Item', icon: PackageCheck },
  { id: 'browse', label: 'Browse Items', icon: Search },
  { id: 'matches', label: 'AI Matches', icon: Sparkles },
  { id: 'activity', label: 'Agent Activity', icon: Activity },
];

export default function Sidebar({
  activeTab,
  onSelectTab,
  pendingMatchesCount = 0,
  isOpen = false,
  onClose,
}) {
  const handleSelect = (id) => {
    onSelectTab(id);
    if (onClose) onClose();
  };

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 backdrop-blur-xs lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-68 flex-col border-r border-blue-100 bg-white transition-transform duration-200 lg:static lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand */}
        <div className="flex h-16 items-center justify-between border-b border-blue-100 px-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-blue-700 text-white shadow-sm shadow-blue-200">
              <Bot className="h-5 w-5" />
            </div>
            <div>
              <span className="text-lg font-bold tracking-tight text-slate-900">
                FindIt <span className="text-blue-600">AI</span>
              </span>
              <p className="text-[11px] font-medium text-slate-400">
                Smart Campus Recovery
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-blue-50 hover:text-blue-600 lg:hidden cursor-pointer"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 space-y-1.5 overflow-y-auto px-3 py-5">
          <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Platform
          </p>
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleSelect(id)}
                className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-sm font-medium transition cursor-pointer ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-sm shadow-blue-200'
                    : 'text-slate-600 hover:bg-blue-50 hover:text-blue-700'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon
                    className={`h-4.5 w-4.5 ${
                      isActive ? 'text-white' : 'text-blue-500'
                    }`}
                  />
                  {label}
                </span>

                {id === 'matches' && pendingMatchesCount > 0 && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : 'bg-blue-100 text-blue-700'
                    }`}
                  >
                    {pendingMatchesCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Bottom Campus Status Card */}
        <div className="m-3 rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50 to-white p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-700">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            AI Matching Active
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
            Every new report is automatically scanned against campus lost &amp;
            found records.
          </p>
        </div>
      </aside>
    </>
  );
}
