import { useEffect, useRef, useState } from 'react';
import { calculateSplit, formatUSD } from '../domain/money';

export default function InspectorPanel({ item, onMutate }) {
  const [draftPct, setDraftPct] = useState(item?.clientPct ?? 60);
  const debounceTimerRef = useRef(null);
  const latestItemRef = useRef(item);

  useEffect(() => {
    latestItemRef.current = item;
    if (item && !item._syncing) {
      setDraftPct(item.clientPct);
    }
  }, [item?.id, item?.clientPct, item?._syncing]);

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  if (!item) {
    return (
      <aside className="rounded-xl border border-[#233C50] bg-[#142838] p-5 text-sm text-slate-400 shadow-sm">
        Select a milestone row to inspect its split ratio and audit trail.
      </aside>
    );
  }

  const effectivePct = item._syncing ? item.clientPct : draftPct;
  const split = calculateSplit(item.amountCents, effectivePct);
  const isLocked = item.status === 'voided';

  function handleSliderChange(e) {
    const nextPct = Number(e.target.value);
    setDraftPct(nextPct);

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = setTimeout(() => {
      const current = latestItemRef.current;
      if (!current || current.status === 'voided') return;
      if (current.clientPct === nextPct) return;

      onMutate(
        current,
        { clientPct: nextPct },
        `Split coalesced to ${nextPct}%`,
        { replacePending: true }
      );
    }, 400);
  }

  return (
    <aside className="space-y-4 rounded-xl border border-[#233C50] bg-[#142838] p-5 shadow-sm">
      <div className="border-b border-[#233C50] pb-3">
        <div className="flex items-center justify-between">
          <span className="font-mono text-xs text-cyan-400">#{item.id}</span>
          {item._syncing && (
            <span className="rounded-full border border-cyan-400/30 bg-cyan-400/10 px-2 py-0.5 text-[10px] font-semibold text-cyan-300">
              QUEUE SYNC
            </span>
          )}
        </div>
        <h2 className="mt-0.5 text-base font-semibold text-slate-100">
          Milestone Inspector
        </h2>
        <p className="mt-1 text-xs text-slate-400">{item.title}</p>
      </div>

      <div className="rounded-lg border border-[#233C50] bg-[#0E1E2B]/70 p-3">
        <div className="text-xs text-slate-400">Base Amount</div>
        <div className="mt-0.5 text-lg font-bold text-slate-100">
          {formatUSD(item.amountCents)}
        </div>
      </div>

      {item._lastRollbackDiff?.length > 0 && (
        <div className="rounded-lg border border-rose-400/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
          <div className="font-semibold text-rose-300">Last Reverted Diff</div>
          <div className="mt-0.5 font-mono text-[11px]">
            {item._lastRollbackDiff.join(' • ')}
          </div>
        </div>
      )}

      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-medium text-slate-300">
          <span>Client Split: {split.clientPct}%</span>
          <span>Provider Split: {split.providerPct}%</span>
        </div>

        <input
          type="range"
          min="0"
          max="100"
          value={draftPct}
          disabled={isLocked}
          onChange={handleSliderChange}
          aria-label="Client split percentage"
          className="w-full accent-cyan-400 disabled:cursor-not-allowed disabled:opacity-50"
        />

        <div className="grid grid-cols-2 gap-2 pt-1 text-xs">
          <div className="rounded-lg border border-[#233C50] bg-[#0E1E2B]/60 p-2.5">
            <div className="text-slate-400">Alpha Ventures</div>
            <div className="mt-0.5 font-semibold text-cyan-300">
              {formatUSD(split.clientCents)}
            </div>
          </div>
          <div className="rounded-lg border border-[#233C50] bg-[#0E1E2B]/60 p-2.5">
            <div className="text-slate-400">DevCorp Labs</div>
            <div className="mt-0.5 font-semibold text-indigo-300">
              {formatUSD(split.providerCents)}
            </div>
          </div>
        </div>

        {split.remainderCents !== 0 && (
          <p className="text-[11px] text-slate-400">
            Remainder adjustment: {formatUSD(split.remainderCents)} assigned to
            Client.
          </p>
        )}
      </div>

      <div className="border-t border-[#233C50] pt-3">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400">
          Audit Trail
        </h3>
        <ul className="mt-2 max-h-52 space-y-1.5 overflow-y-auto pr-1 text-xs text-slate-300">
          {(item.audit || []).map((entry, idx) => (
            <li
              key={idx}
              className="rounded-md border border-[#233C50]/70 bg-[#0E1E2B]/60 px-2.5 py-1.5 leading-snug"
            >
              {entry}
            </li>
          ))}
        </ul>
      </div>
    </aside>
  );
}