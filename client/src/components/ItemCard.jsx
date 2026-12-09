import {
  Calendar,
  CheckCircle2,
  Eye,
  Image as ImageIcon,
  MapPin,
  Trash2,
} from 'lucide-react';

const STATUS_BADGES = {
  open: {
    label: 'Open',
    className: 'bg-slate-100 text-slate-700 border-slate-200',
  },
  matched: {
    label: 'AI Match Found',
    className: 'bg-blue-50 text-blue-700 border-blue-200',
  },
  recovered: {
    label: 'Recovered',
    className: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
};

export default function ItemCard({
  item,
  onSelect,
  onMarkRecovered,
  onDelete,
}) {
  const isLost = item.type === 'lost';
  const statusBadge = STATUS_BADGES[item.status] || STATUS_BADGES.open;

  return (
    <div className="group flex flex-col overflow-hidden rounded-2xl border border-blue-100 bg-white shadow-xs transition hover:border-blue-300 hover:shadow-md">
      {/* Image or clean blue placeholder */}
      <div
        onClick={() => onSelect?.(item)}
        className="relative h-40 w-full cursor-pointer overflow-hidden bg-gradient-to-br from-blue-50 to-slate-100"
      >
        {item.imageUrl ? (
          <img
            src={item.imageUrl}
            alt={item.title}
            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full flex-col items-center justify-center text-blue-300">
            <ImageIcon className="h-9 w-9" />
            <span className="mt-1 text-xs font-medium text-blue-400">
              {item.category}
            </span>
          </div>
        )}

        {/* Top Badges */}
        <div className="absolute top-3 left-3 flex items-center gap-1.5">
          <span
            className={`rounded-full px-2.5 py-1 text-xs font-semibold shadow-xs ${
              isLost
                ? 'bg-blue-700 text-white'
                : 'bg-white text-blue-700 ring-1 ring-blue-200'
            }`}
          >
            {isLost ? 'Lost' : 'Found'}
          </span>
        </div>

        <div className="absolute top-3 right-3">
          <span
            className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold shadow-xs ${statusBadge.className}`}
          >
            {statusBadge.label}
          </span>
        </div>
      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-2">
          <h3
            onClick={() => onSelect?.(item)}
            className="line-clamp-1 cursor-pointer text-base font-semibold text-slate-900 group-hover:text-blue-700"
          >
            {item.title}
          </h3>
          <span className="shrink-0 rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-medium text-slate-600">
            {item.id}
          </span>
        </div>

        <p className="mt-1 text-xs font-medium text-blue-600">
          {item.category}
          {item.color ? ` • ${item.color}` : ''}
          {item.brand ? ` • ${item.brand}` : ''}
        </p>

        <p className="mt-2 line-clamp-2 flex-1 text-sm text-slate-600">
          {item.description || 'No extra description provided.'}
        </p>

        <div className="mt-3 space-y-1 border-t border-slate-100 pt-3 text-xs text-slate-500">
          <div className="flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-blue-500" />
            <span className="truncate">{item.location}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 shrink-0 text-blue-500" />
            <span>
              {item.date}
              {item.time ? ` at ${item.time}` : ''}
            </span>
          </div>
        </div>

        {/* Actions */}
        <div className="mt-4 flex items-center gap-2">
          <button
            type="button"
            onClick={() => onSelect?.(item)}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50/70 px-3 py-2 text-xs font-semibold text-blue-700 transition hover:bg-blue-100 cursor-pointer"
          >
            <Eye className="h-3.5 w-3.5" />
            Details
          </button>

          {item.status !== 'recovered' && onMarkRecovered && (
            <button
              type="button"
              onClick={() => onMarkRecovered(item.id)}
              title="Mark as recovered"
              className="inline-flex items-center justify-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100 cursor-pointer"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Recovered
            </button>
          )}

          {onDelete && (
            <button
              type="button"
              onClick={() => onDelete(item.id)}
              title="Delete report"
              className="inline-flex items-center justify-center rounded-xl border border-slate-200 p-2 text-slate-400 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600 cursor-pointer"
              aria-label={`Delete ${item.title}`}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
