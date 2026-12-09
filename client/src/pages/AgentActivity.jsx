import {
  Activity,
  AlertTriangle,
  Bot,
  CheckCircle2,
  Clock,
  Info,
  Loader2,
  ShieldAlert,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { EmptyState } from '../components/StateFeedback';

const LOG_STATUS_STYLES = {
  success: {
    icon: CheckCircle2,
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  warning: {
    icon: AlertTriangle,
    badge: 'bg-amber-50 text-amber-700 border-amber-200',
  },
  info: {
    icon: Info,
    badge: 'bg-blue-50 text-blue-700 border-blue-200',
  },
};

const STEP_STATUS_BADGES = {
  pending: {
    label: 'Pending',
    icon: Clock,
    className: 'bg-slate-100 text-slate-600 border-slate-200',
  },
  processing: {
    label: 'Processing',
    icon: Loader2,
    className: 'bg-blue-100 text-blue-700 border-blue-200',
    spin: true,
  },
  completed: {
    label: 'Completed',
    icon: CheckCircle2,
    className: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  failed: {
    label: 'Failed',
    icon: XCircle,
    className: 'bg-red-50 text-red-700 border-red-200',
  },
};

export default function AgentActivity({
  agentLogs,
  workflows = [],
  geminiEnabled,
  isScanning,
  onRunScan,
  onTestFailure,
}) {
  const latestWorkflow = workflows[0] || null;

  return (
    <div className="space-y-6">
      {/* Orchestrator Status Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-blue-100 bg-white p-5 shadow-xs">
        <div className="flex items-center gap-3.5">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-white">
            <Bot className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Coordinated 5-Agent Orchestrator
            </h2>
            <p className="text-xs text-slate-500">
              Engine:{' '}
              <span className="font-semibold text-blue-700">
                {geminiEnabled
                  ? 'Google Gemini API (gemini-3.5-flash-lite)'
                  : 'Heuristic Fallback Matcher (Configure GEMINI_API_KEY on server)'}
              </span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onTestFailure && (
            <button
              type="button"
              onClick={onTestFailure}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-800 transition hover:bg-amber-100 cursor-pointer"
            >
              <ShieldAlert className="h-4 w-4" />
              Test Error Resilience
            </button>
          )}
          <button
            type="button"
            onClick={onRunScan}
            disabled={isScanning}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-blue-700 disabled:opacity-60 cursor-pointer"
          >
            <Sparkles
              className={`h-4 w-4 ${isScanning ? 'animate-pulse' : ''}`}
            />
            {isScanning ? 'Orchestrating Agents...' : 'Run 5-Agent Workflow'}
          </button>
        </div>
      </div>

      {/* Real-Time Workflow Execution Order (Agents 1 -> 5) */}
      <section className="rounded-2xl border border-blue-100 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3.5">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Live Workflow Execution Order
            </h3>
            <p className="text-xs text-slate-500">
              {latestWorkflow
                ? `Latest Run: ${latestWorkflow.trigger} — "${latestWorkflow.subjectTitle}"`
                : 'Submit a report or trigger a workflow scan to observe live agent steps.'}
            </p>
          </div>

          {latestWorkflow && (
            <span
              className={`rounded-full border px-3 py-1 text-xs font-semibold capitalize ${
                latestWorkflow.overallStatus === 'completed'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  : latestWorkflow.overallStatus === 'failed'
                  ? 'border-red-200 bg-red-50 text-red-700'
                  : 'border-blue-200 bg-blue-50 text-blue-700'
              }`}
            >
              Workflow {latestWorkflow.overallStatus}
            </span>
          )}
        </div>

        {!latestWorkflow ? (
          <div className="py-10 text-center text-sm text-slate-500">
            No workflow runs recorded yet.
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            {latestWorkflow.steps.map((step) => {
              const badge =
                STEP_STATUS_BADGES[step.status] || STEP_STATUS_BADGES.pending;
              const StepIcon = badge.icon;

              return (
                <div
                  key={step.stepNumber}
                  className={`flex flex-col justify-between gap-3 rounded-xl border p-4 sm:flex-row sm:items-center ${
                    step.status === 'failed'
                      ? 'border-red-200 bg-red-50/40'
                      : step.status === 'processing'
                      ? 'border-blue-300 bg-blue-50/50'
                      : 'border-slate-100 bg-slate-50/60'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-xs font-bold text-white">
                      {step.stepNumber}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-900">
                        {step.agentName}
                      </p>
                      <p className="text-xs font-medium text-blue-700">
                        {step.responsibility}
                      </p>
                      <p className="mt-1 text-xs text-slate-600">
                        {step.detail}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2 self-end sm:self-center">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${badge.className}`}
                    >
                      <StepIcon
                        className={`h-3.5 w-3.5 ${
                          badge.spin ? 'animate-spin' : ''
                        }`}
                      />
                      {badge.label}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Previous Workflow Runs Summary */}
      {workflows.length > 1 && (
        <section className="rounded-2xl border border-blue-100 bg-white p-5 shadow-xs">
          <h3 className="text-sm font-bold text-slate-900">
            Recent Workflow Runs ({workflows.length})
          </h3>
          <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {workflows.slice(1, 5).map((wf) => (
              <div
                key={wf.id}
                className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-2.5 text-xs"
              >
                <div className="min-w-0">
                  <p className="truncate font-semibold text-slate-800">
                    {wf.trigger}: {wf.subjectTitle}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {new Date(wf.startedAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                </div>
                <span
                  className={`ml-2 shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold capitalize ${
                    wf.overallStatus === 'completed'
                      ? 'bg-emerald-100 text-emerald-700'
                      : wf.overallStatus === 'failed'
                      ? 'bg-red-100 text-red-700'
                      : 'bg-blue-100 text-blue-700'
                  }`}
                >
                  {wf.overallStatus}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Chronological Agent Event Timeline */}
      {agentLogs.length === 0 ? (
        <EmptyState
          icon={Activity}
          title="No agent activity yet"
          description="Submit a report or run the 5-agent workflow to see live agent actions."
          actionLabel="Run 5-Agent Workflow"
          onAction={onRunScan}
        />
      ) : (
        <div className="rounded-2xl border border-blue-100 bg-white p-5 shadow-xs">
          <h3 className="mb-4 text-sm font-bold text-slate-900">
            Agent Event Log
          </h3>
          <div className="space-y-3">
            {agentLogs.map((log) => {
              const style =
                LOG_STATUS_STYLES[log.status] || LOG_STATUS_STYLES.info;
              const StatusIcon = style.icon;

              return (
                <div
                  key={log.id}
                  className="flex flex-col justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/60 p-4 sm:flex-row sm:items-center"
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${style.badge}`}
                    >
                      <StatusIcon className="h-4 w-4" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold uppercase tracking-wide text-blue-700">
                          {log.agent}
                        </span>
                        <span className="text-xs text-slate-300">•</span>
                        <span className="text-sm font-semibold text-slate-900">
                          {log.action}
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-slate-600">{log.detail}</p>
                    </div>
                  </div>

                  <span className="shrink-0 text-xs font-medium text-slate-400">
                    {new Date(log.timestamp).toLocaleString([], {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
