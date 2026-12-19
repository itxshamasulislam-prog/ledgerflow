export default function ActivityDrawer({
  open,
  events,
  onClose,
  onClear,
  onRetryEvent,
}) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/60 backdrop-blur-xs"
      onClick={onClose}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Mutation activity and rollback log"
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-md flex-col border-l border-[#233C50] bg-[#142838] p-5 text-slate-100 shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[#233C50] pb-3">
          <div>
            <h2 className="text-base font-semibold text-slate-100">
              Activity &amp; Rollback Log
            </h2>
            <p className="text-xs text-slate-400">
              Per-row queued mutations, latency, and diffs
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClear}
              className="rounded-md border border-[#233C50] bg-[#0E1E2B] px-2.5 py-1 text-xs text-slate-300 hover:text-white"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-[#233C50] bg-[#0E1E2B] px-2.5 py-1 text-xs text-slate-300 hover:text-white"
            >
              Close
            </button>
          </div>
        </div>

        <div className="mt-4 flex-1 space-y-2.5 overflow-y-auto pr-1">
          {!events.length ? (
            <div className="rounded-lg border border-[#233C50] bg-[#0E1E2B]/60 p-6 text-center text-xs text-slate-400">
              No mutation events recorded yet.
            </div>
          ) : (
            events.map((ev) => {
              const badge =
                ev.status === 'committed'
                  ? 'border-teal-400/30 bg-teal-400/10 text-teal-300'
                  : ev.status === 'rolled_back'
                    ? 'border-rose-400/30 bg-rose-400/10 text-rose-300'
                    : 'border-slate-500/30 bg-slate-500/15 text-slate-300';

              return (
                <div
                  key={ev.id}
                  className="rounded-lg border border-[#233C50] bg-[#0E1E2B]/70 p-3 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-cyan-300">
                      #{ev.milestoneId} • {ev.label}
                    </span>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${badge}`}
                    >
                      {ev.status.replace('_', ' ').toUpperCase()}
                    </span>
                  </div>

                  <div className="mt-1 flex items-center justify-between text-[11px] text-slate-400">
                    <span>{ev.timestamp}</span>
                    {typeof ev.latencyMs === 'number' && (
                      <span>{ev.latencyMs}ms</span>
                    )}
                  </div>

                  {ev.diff?.length > 0 && (
                    <div className="mt-1.5 rounded bg-rose-500/10 px-2 py-1 font-mono text-[11px] text-rose-200">
                      {ev.diff.join(' • ')}
                    </div>
                  )}

                  {ev.error && (
                    <div className="mt-1 text-[11px] text-rose-300">
                      {ev.error}
                    </div>
                  )}

                  {ev.status === 'rolled_back' && ev.retryPayload && (
                    <button
                      type="button"
                      onClick={() => onRetryEvent(ev)}
                      className="mt-2 rounded-md border border-amber-400/30 bg-amber-400/10 px-2.5 py-1 text-[11px] font-medium text-amber-300 hover:bg-amber-400/20"
                    >
                      Retry Mutation
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>
      </aside>
    </div>
  );
}