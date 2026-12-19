import { useEffect, useRef, useState } from 'react';
import { calculateSplit, formatUSD, toCents } from '../domain/money';

const FOCUSABLE_SELECTOR =
  'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

export default function MilestoneModal({ onClose, onCreate }) {
  const [title, setTitle] = useState('');
  const [amountDollars, setAmountDollars] = useState('5000');
  const [clientPct, setClientPct] = useState(60);
  const [dueDate, setDueDate] = useState('2027-01-30');
  const [submitting, setSubmitting] = useState(false);

  const dialogRef = useRef(null);
  const openerRef = useRef(null);

  const amountCents = toCents(amountDollars);
  const split = calculateSplit(amountCents, clientPct);

  useEffect(() => {
    openerRef.current = document.activeElement;
    const dialog = dialogRef.current;
    const focusables = dialog?.querySelectorAll(FOCUSABLE_SELECTOR);
    focusables?.[0]?.focus();

    function handleKeyDown(e) {
      if (e.key === 'Escape' && !submitting) {
        onClose();
        return;
      }

      if (e.key === 'Tab' && dialog) {
        const nodes = Array.from(
          dialog.querySelectorAll(FOCUSABLE_SELECTOR)
        ).filter((el) => !el.hasAttribute('disabled'));
        if (!nodes.length) return;

        const first = nodes[0];
        const last = nodes[nodes.length - 1];

        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      openerRef.current?.focus?.();
    };
  }, [onClose, submitting]);

  function handleSubmit(e) {
    e.preventDefault();
    if (submitting || !title.trim() || amountCents <= 0) return;

    setSubmitting(true);
    const id = `MS-${Math.floor(100 + Math.random() * 899)}`;

    onCreate({
      id,
      title: title.trim(),
      amountCents,
      dueDate,
      clientPct: split.clientPct,
      status: 'draft',
      audit: [`Draft created at ${new Date().toLocaleTimeString()}`],
    });
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs"
      onClick={() => !submitting && onClose()}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="milestone-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-xl border border-[#233C50] bg-[#142838] p-6 shadow-2xl"
      >
        <div className="mb-4">
          <h2
            id="milestone-modal-title"
            className="text-lg font-semibold text-slate-100"
          >
            New Milestone Item
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            Creates a draft entry using integer-cent split math.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
              Deliverable Title
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Phase 4 Stripe Webhook Reconciliation"
              className="w-full rounded-lg border border-[#233C50] bg-[#0E1E2B] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Amount (USD)
              </label>
              <input
                type="number"
                min="0.01"
                step="0.01"
                required
                value={amountDollars}
                onChange={(e) => setAmountDollars(e.target.value)}
                className="w-full rounded-lg border border-[#233C50] bg-[#0E1E2B] px-3 py-2 text-sm text-slate-100 focus:border-cyan-400 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Due Date
              </label>
              <input
                type="date"
                required
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full rounded-lg border border-[#233C50] bg-[#0E1E2B] px-3 py-2 text-sm text-slate-100 focus:border-cyan-400 focus:outline-none"
              />
            </div>
          </div>

          <div className="rounded-lg border border-[#233C50] bg-[#0E1E2B]/70 p-3 text-xs">
            <div className="flex items-center justify-between font-medium text-slate-300">
              <span>Client Split: {split.clientPct}%</span>
              <span>Provider Split: {split.providerPct}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="100"
              value={clientPct}
              onChange={(e) => setClientPct(Number(e.target.value))}
              className="mt-2 w-full accent-cyan-400"
            />
            <div className="mt-2 flex justify-between">
              <span className="text-cyan-300">
                Alpha: {formatUSD(split.clientCents)}
              </span>
              <span className="text-indigo-300">
                DevCorp: {formatUSD(split.providerCents)}
              </span>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="rounded-lg border border-[#233C50] bg-[#0E1E2B] px-4 py-2 text-sm font-medium text-slate-300 hover:text-slate-100 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-gradient-to-r from-cyan-500 to-indigo-600 px-4 py-2 text-sm font-medium text-white transition hover:opacity-90 disabled:opacity-50"
            >
              {submitting ? 'Creating…' : 'Create Draft'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}