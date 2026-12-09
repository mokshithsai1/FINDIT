export default function StatCard({
  label,
  value,
  subtext,
  icon: Icon,
  accent = 'blue',
  onClick,
}) {
  const accentStyles = {
    blue: 'bg-blue-50 text-blue-600 border-blue-100',
    sky: 'bg-sky-50 text-sky-600 border-sky-100',
    indigo: 'bg-indigo-50 text-indigo-600 border-indigo-100',
    emerald: 'bg-emerald-50 text-emerald-600 border-emerald-100',
  };

  const Component = onClick ? 'button' : 'div';

  return (
    <Component
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`flex w-full items-start justify-between rounded-2xl border border-blue-100 bg-white p-5 text-left shadow-xs transition ${
        onClick ? 'hover:border-blue-300 hover:shadow-md cursor-pointer' : ''
      }`}
    >
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          {label}
        </p>
        <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
          {value}
        </p>
        {subtext && (
          <p className="mt-1.5 text-xs font-medium text-slate-500">{subtext}</p>
        )}
      </div>

      <div
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${
          accentStyles[accent] || accentStyles.blue
        }`}
      >
        <Icon className="h-5 w-5" />
      </div>
    </Component>
  );
}
