import { formatUSD } from '../domain/money';

export default function KpiStrip({ kpis }) {
  return (
    <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <div className="flex flex-col gap-1 rounded-xl border border-[#233C50] bg-[#142838] p-4 shadow-sm">
        <span className="text-xs font-medium text-slate-400">
          Total Contract Value
        </span>
        <strong className="text-2xl font-bold tracking-tight text-slate-100">
          {formatUSD(kpis.totalContractCents)}
        </strong>
        <small className="text-xs text-slate-400">
          {kpis.counts.all} Total Milestones
        </small>
      </div>

      <div className="flex flex-col gap-1 rounded-xl border border-[#233C50] bg-[#142838] p-4 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-slate-400">
            Released &amp; Approved
          </span>
          <span className="rounded-full border border-teal-400/30 bg-teal-400/10 px-2 py-0.5 text-[11px] font-semibold text-teal-300">
            {kpis.approvedPct}% approved
          </span>
        </div>
        <strong className="text-2xl font-bold tracking-tight text-slate-100">
          {formatUSD(kpis.approvedCents)}
        </strong>
        <small className="text-xs text-slate-400">
          {kpis.counts.approved} milestones complete
        </small>
      </div>

      <div className="flex flex-col gap-1 rounded-xl border border-[#233C50] bg-[#142838] p-4 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-slate-400">
            Escrow / Pending Hold
          </span>
          <span className="rounded-full border border-amber-400/30 bg-amber-400/10 px-2 py-0.5 text-[11px] font-semibold text-amber-300">
            {kpis.counts.pending} pending
          </span>
        </div>
        <strong className="text-2xl font-bold tracking-tight text-slate-100">
          {formatUSD(kpis.pendingCents)}
        </strong>
        <small className="text-xs text-slate-400">
          Rollback failsafe active
        </small>
      </div>

      <div className="flex flex-col gap-1 rounded-xl border border-[#233C50] bg-[#142838] p-4 shadow-sm">
        <span className="text-xs font-medium text-slate-400">
          Owed / Net Settlement
        </span>
        <strong className="text-lg font-bold tracking-tight text-cyan-300">
          Alpha: {formatUSD(kpis.alphaOwedCents)}
        </strong>
        <small className="text-xs font-medium text-indigo-300">
          DevCorp: {formatUSD(kpis.devCorpOwedCents)}
        </small>
      </div>
    </section>
  );
}