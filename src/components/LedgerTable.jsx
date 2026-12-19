import { calculateSplit, formatUSD } from '../domain/money';

const STATUS_STYLES = {
  pending: 'border-amber-400/30 bg-amber-400/10 text-amber-300',
  approved: 'border-teal-400/30 bg-teal-400/10 text-teal-300',
  draft: 'border-slate-500/30 bg-slate-500/15 text-slate-300',
  voided: 'border-rose-400/30 bg-rose-400/10 text-rose-300',
};

export default function LedgerTable({
  items,
  selectedId,
  onSelect,
  onMutate,
}) {
  if (!items.length) {
    return (
      <div className="rounded-xl border border-[#233C50] bg-[#142838] p-10 text-center text-sm text-slate-400">
        No milestones match the current filters.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-[#233C50] bg-[#142838] shadow-sm">
      <table className="w-full border-collapse text-left text-sm">
        <thead className="border-b border-[#233C50] bg-[#0E1E2B]/60 text-xs font-semibold uppercase tracking-wide text-slate-400">
          <tr>
            <th className="px-4 py-3">ID</th>
            <th className="px-4 py-3">Milestone &amp; Split</th>
            <th className="px-4 py-3">Due Date</th>
            <th className="px-4 py-3">Amount</th>
            <th className="px-4 py-3">Status</th>
            <th className="px-4 py-3">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#233C50]/70">
          {items.map((item) => {
            const split = calculateSplit(item.amountCents, item.clientPct);
            const isSelected = item.id === selectedId;
            const isVoided = item.status === 'voided';
            const badgeClass =
              STATUS_STYLES[item.status] || STATUS_STYLES.draft;

            return (
              <tr
                key={item.id}
                onClick={() => onSelect(item.id)}
                className={`cursor-pointer transition ${
                  isSelected ? 'bg-[#1b3347]' : 'hover:bg-[#1b3347]/50'
                }`}
              >
                <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-cyan-400">
                  #{item.id}
                </td>

                <td className="px-4 py-3">
                  <div
                    className={`font-semibold ${
                      isVoided
                        ? 'text-slate-500 line-through'
                        : 'text-slate-100'
                    }`}
                  >
                    {item.title}
                  </div>
                  <div className="mt-0.5 text-xs text-slate-400">
                    Alpha: {formatUSD(split.clientCents)} ({split.clientPct}%)
                    {' • '}
                    DevCorp: {formatUSD(split.providerCents)} (
                    {split.providerPct}%)
                  </div>
                </td>

                <td className="whitespace-nowrap px-4 py-3 text-slate-300">
                  {item.dueDate}
                </td>

                <td className="whitespace-nowrap px-4 py-3 font-semibold text-slate-100">
                  {formatUSD(item.amountCents)}
                </td>

                <td className="px-4 py-3">
                  <span
                    className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${badgeClass}`}
                  >
                    {item._syncing ? 'SYNCING…' : item.status.toUpperCase()}
                  </span>
                  {item._error && (
                    <div
                      role="status"
                      aria-live="polite"
                      className="mt-1 text-[11px] font-medium text-rose-400"
                    >
                      {item._error}
                    </div>
                  )}
                </td>

                <td
                  onClick={(e) => e.stopPropagation()}
                  className="whitespace-nowrap px-4 py-3"
                >
                  <div className="flex flex-wrap gap-1.5">
                    {item.status === 'pending' && (
                      <>
                        <button
                          type="button"
                          disabled={item._syncing}
                          onClick={() =>
                            onMutate(item, { status: 'approved' }, 'Approve')
                          }
                          className="rounded-md bg-gradient-to-r from-cyan-500 to-indigo-600 px-2.5 py-1 text-xs font-medium text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          disabled={item._syncing}
                          onClick={() =>
                            onMutate(item, { status: 'voided' }, 'Void')
                          }
                          className="rounded-md border border-rose-400/30 bg-rose-500/10 px-2.5 py-1 text-xs font-medium text-rose-300 hover:bg-rose-500/20 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          Void
                        </button>
                      </>
                    )}

                    {item.status === 'draft' && (
                      <button
                        type="button"
                        disabled={item._syncing}
                        onClick={() =>
                          onMutate(item, { status: 'pending' }, 'Submit')
                        }
                        className="rounded-md border border-[#233C50] bg-[#0E1E2B] px-2.5 py-1 text-xs font-medium text-slate-200 hover:border-cyan-400/50 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        Submit
                      </button>
                    )}

                    {item._error && item.status !== 'voided' && (
                      <button
                        type="button"
                        disabled={item._syncing}
                        onClick={() =>
                          onMutate(
                            item,
                            {
                              status:
                                item.status === 'draft'
                                  ? 'pending'
                                  : 'approved',
                            },
                            'Retry'
                          )
                        }
                        className="rounded-md border border-amber-400/30 bg-amber-400/10 px-2.5 py-1 text-xs font-medium text-amber-300 hover:bg-amber-400/20 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        Retry
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}