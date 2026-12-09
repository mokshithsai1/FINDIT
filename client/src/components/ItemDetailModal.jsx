import {
  Calendar,
  CheckCircle2,
  Image as ImageIcon,
  Mail,
  MapPin,
  Tag,
  User,
  X,
} from 'lucide-react';

export default function ItemDetailModal({ item, onClose, onMarkRecovered }) {
  if (!item) return null;

  const isLost = item.type === 'lost';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-blue-100 bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Image Header */}
        <div className="relative h-52 w-full bg-gradient-to-br from-blue-50 to-slate-100">
          {item.imageUrl ? (
            <img
              src={item.imageUrl}
              alt={item.title}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full flex-col items-center justify-center text-blue-300">
              <ImageIcon className="h-12 w-12" />
              <span className="mt-1 text-xs font-medium text-blue-400">
                No photo uploaded
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={onClose}
            className="absolute top-3 right-3 rounded-full bg-white/90 p-2 text-slate-700 shadow-sm hover:bg-white cursor-pointer"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>

          <span
            className={`absolute bottom-3 left-3 rounded-full px-3 py-1 text-xs font-semibold shadow-sm ${
              isLost ? 'bg-blue-700 text-white' : 'bg-white text-blue-700'
            }`}
          >
            {isLost ? 'Lost Item' : 'Found Item'}
          </span>
        </div>

        {/* Body */}
        <div className="p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="font-mono text-xs font-semibold text-blue-600">
                Report ID: {item.id}
              </span>
              <h2 className="mt-0.5 text-xl font-bold text-slate-900">
                {item.title}
              </h2>
            </div>
            <span className="shrink-0 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-xs font-semibold capitalize text-blue-700">
              {item.status}
            </span>
          </div>

          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            {item.description || 'No additional description provided.'}
          </p>

          {item.aiAnalysis && (
            <div className="mt-4 rounded-xl border border-blue-200 bg-blue-50/50 p-3.5 text-xs text-slate-700">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold uppercase tracking-wide text-blue-800">
                  AI Extracted Attributes
                </span>
                <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-blue-700 ring-1 ring-blue-200">
                  {item.aiAnalysis.source === 'gemini-ai'
                    ? 'Gemini AI'
                    : 'Text Fallback'}
                </span>
              </div>
              <p className="mt-1.5 text-slate-700">
                {item.aiAnalysis.objectDescription}
              </p>
              <p className="mt-1 text-slate-600">
                Category: <strong>{item.aiAnalysis.objectCategory}</strong> •
                Colour: <strong>{item.aiAnalysis.mainColour}</strong> • Brand:{' '}
                <strong>{item.aiAnalysis.brand}</strong>
              </p>
              {item.aiAnalysis.distinctiveCharacteristics?.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {item.aiAnalysis.distinctiveCharacteristics.map((trait, i) => (
                    <span
                      key={i}
                      className="rounded-md bg-white px-2 py-0.5 text-[11px] font-medium text-blue-700 ring-1 ring-blue-100"
                    >
                      {trait}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="mt-5 grid grid-cols-1 gap-3 rounded-xl border border-blue-100 bg-blue-50/40 p-4 text-sm sm:grid-cols-2">
            <div className="flex items-center gap-2 text-slate-700">
              <Tag className="h-4 w-4 text-blue-600" />
              <span>
                {item.category}
                {item.color ? ` • ${item.color}` : ''}
                {item.brand ? ` • ${item.brand}` : ''}
              </span>
            </div>
            <div className="flex items-center gap-2 text-slate-700">
              <Calendar className="h-4 w-4 text-blue-600" />
              <span>
                {item.date}
                {item.time ? ` at ${item.time}` : ''}
              </span>
            </div>
            <div className="flex items-center gap-2 text-slate-700 sm:col-span-2">
              <MapPin className="h-4 w-4 shrink-0 text-blue-600" />
              <span>{item.location}</span>
            </div>
            <div className="flex items-center gap-2 text-slate-700">
              <User className="h-4 w-4 text-blue-600" />
              <span>{item.reporterName || 'Campus Member'}</span>
            </div>
            {item.reporterEmail && (
              <div className="flex items-center gap-2 text-slate-700">
                <Mail className="h-4 w-4 text-blue-600" />
                <a
                  href={`mailto:${item.reporterEmail}`}
                  className="truncate text-blue-600 hover:underline"
                >
                  {item.reporterEmail}
                </a>
              </div>
            )}
          </div>

          <div className="mt-6 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Close
            </button>
            {item.status !== 'recovered' && (
              <button
                type="button"
                onClick={() => {
                  onMarkRecovered(item.id);
                  onClose();
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 cursor-pointer"
              >
                <CheckCircle2 className="h-4 w-4" />
                Mark as Recovered
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
