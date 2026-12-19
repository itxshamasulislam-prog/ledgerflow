import { useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { INITIAL_MILESTONES, mutateMilestone } from './api/mockLedgerApi';
import ActivityDrawer from './components/ActivityDrawer';
import FilterBar from './components/FilterBar';
import InspectorPanel from './components/InspectorPanel';
import KpiStrip from './components/KpiStrip';
import LedgerTable from './components/LedgerTable';
import MilestoneModal from './components/MilestoneModal';
import { computeKpis, filterAndSortItems } from './domain/selectors';
import { ledgerReducer } from './state/ledgerReducer';

const VALID_STATUSES = new Set(['all', 'pending', 'approved', 'draft', 'voided']);
const VALID_SORTS = new Set([
  'date-desc',
  'date-asc',
  'amount-desc',
  'amount-asc',
]);

function readUrlFilters() {
  const params = new URLSearchParams(window.location.search);
  const rawStatus = params.get('status') || 'all';
  const rawSort = params.get('sort') || 'date-desc';

  return {
    status: VALID_STATUSES.has(rawStatus) ? rawStatus : 'all',
    search: params.get('search') || '',
    sort: VALID_SORTS.has(rawSort) ? rawSort : 'date-desc',
  };
}

export default function App() {
  const [state, dispatch] = useReducer(ledgerReducer, {
    items: INITIAL_MILESTONES,
  });
  const [filters, setFilters] = useState(readUrlFilters);
  const [flakyMode, setFlakyMode] = useState(true);
  const [selectedId, setSelectedId] = useState(INITIAL_MILESTONES[0]?.id || null);
  const [modalOpen, setModalOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [activityLog, setActivityLog] = useState([]);

  // Per-row serialized queue & active AbortController map
  const rowQueuesRef = useRef(new Map());
  const rowControllersRef = useRef(new Map());
  const latestItemsRef = useRef(state.items);
  latestItemsRef.current = state.items;

  useEffect(() => {
    const handlePopState = () => setFilters(readUrlFilters());
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    const params = new URLSearchParams();
    if (filters.status !== 'all') params.set('status', filters.status);
    if (filters.search.trim()) params.set('search', filters.search.trim());
    if (filters.sort !== 'date-desc') params.set('sort', filters.sort);

    const qs = params.toString();
    const nextUrl = qs
      ? `${window.location.pathname}?${qs}`
      : window.location.pathname;
    window.history.replaceState(null, '', nextUrl);
  }, [filters]);

  const kpis = useMemo(() => computeKpis(state.items), [state.items]);
  const visibleItems = useMemo(
    () => filterAndSortItems(state.items, filters),
    [state.items, filters]
  );

  const selectedItem =
    state.items.find((item) => item.id === selectedId) || visibleItems[0] || null;

  const failedCount = useMemo(
    () => activityLog.filter((ev) => ev.status === 'rolled_back').length,
    [activityLog]
  );

  function updateFilters(patch) {
    setFilters((prev) => ({ ...prev, ...patch }));
  }

  function enqueueRowMutation(id, task) {
    const prevQueue = rowQueuesRef.current.get(id) || Promise.resolve();
    const nextQueue = prevQueue.catch(() => {}).then(task);
    rowQueuesRef.current.set(id, nextQueue);
    return nextQueue;
  }

  function handleMutate(item, patch, label, options = {}) {
    const { replacePending = false } = options;

    if (replacePending) {
      rowControllersRef.current.get(item.id)?.abort();
    }

    return enqueueRowMutation(item.id, async () => {
      const currentItem =
        latestItemsRef.current.find((row) => row.id === item.id) || item;
      const reqId = `${item.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const idempotencyKey = `${item.id}-${JSON.stringify(patch)}-${Date.now()}`;
      const previousSnapshot = {
        ...currentItem,
        audit: [...(currentItem.audit || [])],
      };

      const controller = new AbortController();
      rowControllersRef.current.set(item.id, controller);

      const eventId = `ev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setActivityLog((prev) => [
        {
          id: eventId,
          milestoneId: item.id,
          label,
          status: 'queued',
          timestamp: new Date().toLocaleTimeString(),
          retryPayload: { milestoneId: item.id, patch, label },
        },
        ...prev.slice(0, 49),
      ]);

      dispatch({
        type: 'OPTIMISTIC_UPDATE',
        payload: {
          id: item.id,
          patch,
          reqId,
          logEntry: `Optimistic: ${label} dispatched`,
        },
      });

      try {
        const result = await mutateMilestone({
          id: item.id,
          patch,
          idempotencyKey,
          flakyMode,
          signal: controller.signal,
        });

        dispatch({
          type: 'COMMIT_UPDATE',
          payload: {
            id: item.id,
            reqId,
            timestamp: result.timestamp,
          },
        });

        setActivityLog((prev) =>
          prev.map((ev) =>
            ev.id === eventId
              ? {
                  ...ev,
                  status: 'committed',
                  latencyMs: result.latencyMs,
                  timestamp: result.timestamp,
                }
              : ev
          )
        );
      } catch (err) {
        const isAborted = err?.name === 'AbortError';

        dispatch({
          type: 'ROLLBACK_UPDATE',
          payload: {
            id: item.id,
            reqId,
            previousSnapshot,
            failedPatch: patch,
            errorMsg: err.message,
            aborted: isAborted,
          },
        });

        const diff = Object.keys(patch)
          .filter((k) => previousSnapshot[k] !== patch[k])
          .map((k) => `${k}: ${patch[k]} ← ${previousSnapshot[k]}`);

        setActivityLog((prev) =>
          prev.map((ev) =>
            ev.id === eventId
              ? {
                  ...ev,
                  status: isAborted ? 'aborted' : 'rolled_back',
                  latencyMs: err.latencyMs,
                  error: isAborted ? 'Aborted by newer slider edit' : err.message,
                  diff,
                }
              : ev
          )
        );
      } finally {
        if (rowControllersRef.current.get(item.id) === controller) {
          rowControllersRef.current.delete(item.id);
        }
      }
    });
  }

  function handleRetryEvent(event) {
    const target = state.items.find((row) => row.id === event.milestoneId);
    if (!target || !event.retryPayload) return;
    setSelectedId(target.id);
    handleMutate(
      target,
      event.retryPayload.patch,
      `Retry: ${event.retryPayload.label}`
    );
  }

  function handleExportCsv() {
    const header = 'ID,Title,Due Date,Amount USD,Client %,Status\n';
    const escapeCsv = (val) => `"${String(val).replaceAll('"', '""')}"`;
    const rows = state.items
      .map((item) =>
        [
          item.id,
          escapeCsv(item.title),
          item.dueDate,
          (item.amountCents / 100).toFixed(2),
          item.clientPct,
          item.status.toUpperCase(),
        ].join(',')
      )
      .join('\n');

    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'ledgerflow-audit.csv';
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="min-h-screen bg-[#0E1E2B] text-slate-100">
      <div className="mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-6">
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#233C50] bg-[#142838] px-5 py-4 shadow-sm">
          <div>
            <h1 className="bg-gradient-to-r from-cyan-400 to-indigo-400 bg-clip-text text-lg font-bold tracking-tight text-transparent sm:text-xl">
              LedgerFlow // Split-Bill &amp; Escrow Milestone Tracker
            </h1>
            <p className="mt-0.5 text-xs text-slate-400 sm:text-sm">
              Contract #402-DELTA • Alpha Ventures (60%) • DevCorp Labs (40%)
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setFlakyMode((prev) => !prev)}
              className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                flakyMode
                  ? 'border-teal-400/40 bg-teal-400/10 text-teal-300'
                  : 'border-[#233C50] bg-[#0E1E2B] text-slate-400'
              }`}
            >
              {flakyMode ? '● Flaky Mode: ON (30% err)' : '○ Flaky Mode: OFF'}
            </button>

            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="rounded-lg border border-[#233C50] bg-[#0E1E2B] px-3.5 py-1.5 text-xs font-medium text-slate-200 hover:border-cyan-400/50 sm:text-sm"
            >
              Activity{failedCount > 0 ? ` (${failedCount} err)` : ''}
            </button>

            <button
              type="button"
              onClick={handleExportCsv}
              className="rounded-lg border border-[#233C50] bg-[#0E1E2B] px-3.5 py-1.5 text-xs font-medium text-slate-200 hover:border-cyan-400/50 sm:text-sm"
            >
              Export CSV
            </button>

            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="rounded-lg bg-gradient-to-r from-cyan-500 to-indigo-600 px-3.5 py-1.5 text-xs font-medium text-white shadow-sm transition hover:opacity-90 sm:text-sm"
            >
              + New Milestone
            </button>
          </div>
        </header>

        <KpiStrip kpis={kpis} />

        <FilterBar
          filters={filters}
          counts={kpis.counts}
          onChange={updateFilters}
        />

        <main className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[1fr_340px]">
          <LedgerTable
            items={visibleItems}
            selectedId={selectedItem?.id}
            onSelect={setSelectedId}
            onMutate={handleMutate}
          />

          <InspectorPanel item={selectedItem} onMutate={handleMutate} />
        </main>
      </div>

      <ActivityDrawer
        open={drawerOpen}
        events={activityLog}
        onClose={() => setDrawerOpen(false)}
        onClear={() => setActivityLog([])}
        onRetryEvent={handleRetryEvent}
      />

      {modalOpen && (
        <MilestoneModal
          onClose={() => setModalOpen(false)}
          onCreate={(newItem) => {
            dispatch({ type: 'ADD_ITEM', payload: newItem });
            setSelectedId(newItem.id);
            setModalOpen(false);
          }}
        />
      )}
    </div>
  );
}