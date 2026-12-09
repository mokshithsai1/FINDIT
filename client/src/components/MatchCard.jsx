import { useState } from 'react';
import {
  AlertTriangle,
  Bot,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Image as ImageIcon,
  Loader2,
  MapPin,
  ShieldCheck,
  Sparkles,
  XCircle,
} from 'lucide-react';

const VERIFICATION_BADGES = {
  pending: {
    label: 'Pending Verification',
    className: 'bg-blue-100 text-blue-700 border-blue-200',
  },
  confirmed: {
    label: 'Verified & Recovered',
    className: 'bg-emerald-100 text-emerald-700 border-emerald-200',
  },
  dismissed: {
    label: 'Dismissed',
    className: 'bg-slate-100 text-slate-600 border-slate-200',
  },
};

function ItemComparisonBox({ item, badgeLabel, badgeClass, containerClass }) {
  return (
    <div className={`rounded-xl border p-4 ${containerClass}`}>
      <div className="flex items-center justify-between gap-2">
        <span
          className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${badgeClass}`}
        >
          {badgeLabel}
        </span>
        <span className="font-mono text-[11px] font-medium text-slate-500">
          {item.id}
        </span>
      </div>

      <div className="mt-3 flex items-start gap-3">
        <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg border border-blue-100 bg-white">
          {item.imageUrl ? (
            <img
              src={item.imageUrl}
              alt={item.title}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-blue-200">
              <ImageIcon className="h-6 w-6" />
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <h4 className="font-semibold text-slate-900">{item.title}</h4>
          <p className="mt-0.5 text-xs font-medium text-blue-700">
            {item.category}
            {item.color ? ` • ${item.color}` : ''}
            {item.brand ? ` • ${item.brand}` : ''}
          </p>
        </div>
      </div>

      <p className="mt-2.5 text-xs leading-relaxed text-slate-600">
        {item.description || 'No description provided.'}
      </p>

      <div className="mt-3 space-y-1 border-t border-slate-200/70 pt-2.5 text-xs text-slate-500">
        <div className="flex items-center gap-1.5">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-blue-600" />
          <span>{item.location}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <Calendar className="h-3.5 w-3.5 shrink-0 text-blue-600" />
          <span>
            {item.date}
            {item.time ? ` at ${item.time}` : ''} • Reported by{' '}
            {item.reporterName || 'Campus Member'}
          </span>
        </div>
      </div>

      {item.aiAnalysis && (
        <div className="mt-2.5 rounded-lg border border-blue-100 bg-white/80 px-2.5 py-2 text-[11px] text-slate-600">
          <span className="font-semibold text-blue-700">
            {item.aiAnalysis.source === 'gemini-ai'
              ? 'AI Extracted Attributes:'
              : 'Text Attributes:'}
          </span>{' '}
          {item.aiAnalysis.objectCategory} • {item.aiAnalysis.mainColour}
          {item.aiAnalysis.brand ? ` • ${item.aiAnalysis.brand}` : ''}
          {item.aiAnalysis.distinctiveCharacteristics?.length > 0 && (
            <span className="block text-slate-500">
              Traits: {item.aiAnalysis.distinctiveCharacteristics.join(', ')}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

export default function MatchCard({
  match,
  lostItem,
  foundItem,
  rank,
  onVerifyAnswers,
  onConfirm,
  onDismiss,
}) {
  const [answerMap, setAnswerMap] = useState({});
  const [isVerifying, setIsVerifying] = useState(false);
  const [verifyError, setVerifyError] = useState('');

  if (!lostItem || !foundItem) return null;

  const isConfirmed = match.status === 'confirmed';
  const isDismissed = match.status === 'dismissed';
  const isFallback = Boolean(match.isFallback || match.engine !== 'gemini-ai');
  const verification =
    VERIFICATION_BADGES[match.status] || VERIFICATION_BADGES.pending;

  const breakdown = match.breakdown || {
    visualSimilarity: match.confidence,
    descriptionSimilarity: match.confidence,
    locationProximity: match.confidence,
    timeProximity: match.confidence,
  };

  const reasons =
    match.matchingReasons && match.matchingReasons.length > 0
      ? match.matchingReasons
      : match.signals || [];

  const uncertainties = match.differencesOrUncertainty || [];
  const questions = match.verification?.questions || [];
  const evaluation = match.verification?.evaluation || null;
  const handover = match.handoverInstructions || null;

  const criteriaRows = [
    {
      label: isFallback
        ? 'Attribute & Colour Overlap (Heuristic — not image AI)'
        : 'Visual Similarity',
      weight: '40%',
      score: breakdown.visualSimilarity,
    },
    {
      label: 'Description Similarity',
      weight: '30%',
      score: breakdown.descriptionSimilarity,
    },
    {
      label: 'Location Proximity',
      weight: '20%',
      score: breakdown.locationProximity,
    },
    {
      label: 'Time Proximity',
      weight: '10%',
      score: breakdown.timeProximity,
    },
  ];

  const handleSubmitVerification = async (e) => {
    e.preventDefault();
    setVerifyError('');

    const payload = questions.map((q) => ({
      id: q.id,
      answer: (answerMap[q.id] || '').trim(),
    }));

    if (payload.every((a) => !a.answer)) {
      setVerifyError('Please answer at least one verification question.');
      return;
    }

    setIsVerifying(true);
    try {
      await onVerifyAnswers?.(match.id, payload);
    } catch (err) {
      setVerifyError(err.message || 'Verification check failed.');
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <div
      className={`rounded-2xl border bg-white p-5 shadow-xs transition ${
        isConfirmed
          ? 'border-emerald-200 bg-emerald-50/15'
          : isDismissed
          ? 'border-slate-200 opacity-70'
          : 'border-blue-100 hover:border-blue-300'
      }`}
    >
      {/* Top Summary Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-3">
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl font-bold ${
              isConfirmed
                ? 'bg-emerald-100 text-emerald-700'
                : 'bg-blue-600 text-white'
            }`}
          >
            {match.confidence}%
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              {rank && match.status === 'pending' && (
                <span className="rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-bold text-blue-700">
                  Top #{rank}
                </span>
              )}
              <span className="text-sm font-bold text-slate-900">
                {match.confidence}% Overall Match Score
              </span>

              <span
                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${verification.className}`}
              >
                {verification.label}
              </span>

              {isFallback ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                  <AlertTriangle className="h-3 w-3" />
                  Demo / Heuristic Match
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-blue-700">
                  <Sparkles className="h-3 w-3" />
                  Gemini AI Match
                </span>
              )}
            </div>

            <p className="mt-1 text-xs text-slate-500">
              {match.reason ||
                'Evaluated across visual, description, location, and time criteria.'}
            </p>
          </div>
        </div>

        <div className="w-full sm:w-40">
          <div className="flex justify-between text-[11px] font-medium text-slate-500">
            <span>Confidence</span>
            <span>{match.confidence}%</span>
          </div>
          <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-blue-100">
            <div
              className={`h-full rounded-full ${
                isConfirmed ? 'bg-emerald-500' : 'bg-blue-600'
              }`}
              style={{ width: `${match.confidence}%` }}
            />
          </div>
        </div>
      </div>

      {/* Explicit Fallback Transparency Banner */}
      {isFallback && (
        <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/70 px-3.5 py-2.5 text-xs text-amber-900">
          <Bot className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
          <span>
            {match.fallbackNotice ||
              'Demo / Heuristic Fallback Match — scored from category, colour, description, location, and date/time (not actual Gemini image similarity).'}
          </span>
        </div>
      )}

      {/* Side-by-side Lost vs Found Details */}
      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
        <ItemComparisonBox
          item={lostItem}
          badgeLabel="Lost Item"
          badgeClass="bg-blue-700 text-white"
          containerClass="border-blue-100 bg-blue-50/30"
        />
        <ItemComparisonBox
          item={foundItem}
          badgeLabel="Found Item"
          badgeClass="bg-white text-blue-700 ring-1 ring-blue-200"
          containerClass="border-blue-100 bg-slate-50"
        />
      </div>

      {/* 4-Factor Weighted Breakdown */}
      <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50/70 p-4">
        <p className="text-xs font-bold uppercase tracking-wide text-slate-600">
          Weighted Score Breakdown
        </p>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {criteriaRows.map((row) => (
            <div key={row.label}>
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-700">
                  {row.label}{' '}
                  <span className="text-slate-400">({row.weight})</span>
                </span>
                <span className="font-semibold text-slate-900">
                  {row.score}%
                </span>
              </div>
              <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                <div
                  className={`h-full rounded-full ${
                    isFallback && row.weight === '40%'
                      ? 'bg-amber-500'
                      : 'bg-blue-600'
                  }`}
                  style={{ width: `${row.score}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Matching Reasons & Differences / Uncertainty */}
      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-blue-100 bg-blue-50/30 p-3.5">
          <p className="text-xs font-bold uppercase tracking-wide text-blue-800">
            Matching Reasons
          </p>
          {reasons.length === 0 ? (
            <p className="mt-1.5 text-xs text-slate-500">
              No strong matching reasons recorded.
            </p>
          ) : (
            <ul className="mt-2 space-y-1 text-xs text-slate-700">
              {reasons.map((r, idx) => (
                <li key={idx} className="flex items-start gap-1.5">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-600" />
                  <span>{r}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-xl border border-amber-200/80 bg-amber-50/40 p-3.5">
          <p className="text-xs font-bold uppercase tracking-wide text-amber-900">
            Differences &amp; Uncertainty
          </p>
          {uncertainties.length === 0 ? (
            <p className="mt-1.5 text-xs text-slate-500">
              No major discrepancies flagged.
            </p>
          ) : (
            <ul className="mt-2 space-y-1 text-xs text-amber-950">
              {uncertainties.map((u, idx) => (
                <li key={idx} className="flex items-start gap-1.5">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                  <span>{u}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* AGENT 3: Private Ownership Verification */}
      {match.status === 'pending' && questions.length > 0 && (
        <div className="mt-4 rounded-xl border border-blue-200 bg-blue-50/40 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4.5 w-4.5 text-blue-700" />
              <h5 className="text-xs font-bold uppercase tracking-wide text-blue-900">
                Agent 3: Private Ownership Verification
              </h5>
            </div>
            <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-blue-700 ring-1 ring-blue-200">
              Hidden answers never exposed
            </span>
          </div>

          <form onSubmit={handleSubmitVerification} className="mt-3 space-y-3">
            {questions.map((q, idx) => (
              <div key={q.id}>
                <label className="block text-xs font-semibold text-slate-800">
                  Q{idx + 1}. {q.question}
                </label>
                <input
                  type="text"
                  value={answerMap[q.id] || ''}
                  onChange={(e) =>
                    setAnswerMap((prev) => ({
                      ...prev,
                      [q.id]: e.target.value,
                    }))
                  }
                  placeholder="Enter your private verification answer..."
                  className="mt-1 w-full rounded-xl border border-blue-200 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>
            ))}

            {verifyError && (
              <p className="text-xs font-medium text-red-600">{verifyError}</p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <span className="text-[11px] text-slate-500">
                AI evaluates responses, but manual confirmation is required for
                final ownership approval.
              </span>
              <button
                type="submit"
                disabled={isVerifying}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-60 cursor-pointer"
              >
                {isVerifying && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {isVerifying
                  ? 'Evaluating Answers...'
                  : 'Submit Answers for Verification'}
              </button>
            </div>
          </form>

          {evaluation && (
            <div
              className={`mt-3 rounded-xl border p-3 text-xs ${
                evaluation.passed
                  ? 'border-emerald-200 bg-emerald-50/70 text-emerald-900'
                  : 'border-amber-200 bg-amber-50/80 text-amber-950'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold">
                  Verification Evaluation Score: {evaluation.score}% (
                  {evaluation.passed
                    ? 'Likely Owner — Awaiting Manual Approval'
                    : 'Needs Manual Review'}
                  )
                </span>
                <span className="rounded bg-white px-2 py-0.5 text-[10px] font-semibold uppercase text-slate-600">
                  {evaluation.evaluatedBy === 'gemini-ai'
                    ? 'Gemini Evaluated'
                    : 'Fallback Evaluated'}
                </span>
              </div>
              <p className="mt-1">{evaluation.summary}</p>
            </div>
          )}
        </div>
      )}

      {/* AGENT 5: Recovery Coordinator & Handover Instructions */}
      {handover && (
        <div
          className={`mt-4 rounded-xl border p-4 text-xs ${
            isConfirmed
              ? 'border-emerald-200 bg-emerald-50/50 text-emerald-950'
              : 'border-blue-100 bg-slate-50 text-slate-800'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ClipboardCheck className="h-4 w-4 text-blue-700" />
              <span className="font-bold uppercase tracking-wide">
                Agent 5: Recovery Coordinator &amp; Handover Instructions
              </span>
            </div>
            {handover.handoverCode && (
              <span className="rounded-md bg-white px-2 py-0.5 font-mono font-bold text-blue-700 ring-1 ring-blue-200">
                {handover.handoverCode}
              </span>
            )}
          </div>
          <p className="mt-1.5 font-semibold">
            Status: {handover.status} • Pickup: {handover.pickupLocation} (
            {handover.hours})
          </p>
          <ul className="mt-2 list-disc space-y-1 pl-4">
            {(handover.steps || []).map((step, i) => (
              <li key={i}>{step}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Manual Approval Actions (Never auto-marked recovered) */}
      {match.status === 'pending' && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
          <span className="text-[11px] font-medium text-slate-500">
            Recovery Status:{' '}
            <strong className="text-slate-700">
              {match.recoveryStatus === 'awaiting_manual_approval'
                ? 'Awaiting Manual Confirmation'
                : 'Awaiting Ownership Verification'}
            </strong>
          </span>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onDismiss(match.id)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              <XCircle className="h-4 w-4" />
              Dismiss Match
            </button>
            <button
              type="button"
              onClick={() => onConfirm(match.id)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-blue-700 cursor-pointer"
            >
              <CheckCircle2 className="h-4 w-4" />
              Confirm Ownership &amp; Mark Recovered
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
