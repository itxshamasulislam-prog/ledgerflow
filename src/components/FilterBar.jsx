const STATUS_TABS = [
  { key: 'all', label: 'All Items' },
  { key: 'pending', label: 'Pending Approval' },
  { key: 'approved', label: 'Approved' },
  { key: 'draft', label: 'Draft' },
  { key: 'voided', label: 'Voided' },
];

export default function FilterBar({ filters, counts, onChange }) {
  return (
    <section className="flex flex-wrap items-center justify-between gap-3">
      <div
        role="tablist"
        aria-label="Milestone status filters"
        className="flex flex-wrap gap-1.5"
      >
        {STATUS_TABS.map((tab) => {
          const isActive = filters.status === tab.key;
          const count = counts?.[tab.key] ?? 0;

          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onChange({ status: tab.key })}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition sm:text-sm ${
                isActive
                  ? 'border-transparent bg-gradient-to-r from-cyan-500 to-indigo-600 text-white shadow-sm'
                  : 'border-[#233C50] bg-[#142838] text-slate-300 hover:border-cyan-500/50 hover:text-slate-100'
              }`}
            >
              {tab.label} ({count})
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <input
          type="search"
          value={filters.search}
          onChange={(e) => onChange({ search: e.target.value })}
          placeholder="Search ID or milestone..."
          aria-label="Search milestones"
          className="w-56 rounded-lg border border-[#233C50] bg-[#142838] px-3 py-1.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
        />

        <select
          value={filters.sort}
          onChange={(e) => onChange({ sort: e.target.value })}
          aria-label="Sort milestones"
          className="rounded-lg border border-[#233C50] bg-[#142838] px-3 py-1.5 text-sm text-slate-100 focus:border-cyan-400 focus:outline-none"
        >
          <option value="date-desc">Sort: Newest</option>
          <option value="date-asc">Sort: Oldest</option>
          <option value="amount-desc">Amount: High → Low</option>
          <option value="amount-asc">Amount: Low → High</option>
        </select>
      </div>
    </section>
  );
}