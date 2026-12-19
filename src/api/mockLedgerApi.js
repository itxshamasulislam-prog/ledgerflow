const completedRequests = new Map();

export const INITIAL_MILESTONES = [
    {
        id: 'MS-009',
        title: 'Phase 3: Auth & Identity Service (RBAC & JWT)',
        dueDate: '2026-12-18',
        amountCents: 1850000,
        clientPct: 60,
        status: 'pending',
        audit: ['Submitted for approval on Dec 15'],
    },
    {
        id: 'MS-008',
        title: 'Sprint 4 Frontend Foundation (Vite + JS + Tailwind)',
        dueDate: '2026-12-12',
        amountCents: 2400000,
        clientPct: 60,
        status: 'approved',
        audit: ['Approved & released on Dec 12'],
    },
    {
        id: 'MS-007',
        title: 'API Integration & Webhooks Gateway',
        dueDate: '2026-12-10',
        amountCents: 1200000,
        clientPct: 60,
        status: 'pending',
        audit: ['Submitted for approval on Dec 09'],
    },
    {
        id: 'MS-010',
        title: 'Post-launch Warranty Support Period',
        dueDate: '2027-01-15',
        amountCents: 800000,
        clientPct: 60,
        status: 'draft',
        audit: ['Draft created on Dec 01'],
    },
    {
        id: 'MS-005',
        title: 'Legacy Migration Sub-Task',
        dueDate: '2026-11-28',
        amountCents: 650000,
        clientPct: 60,
        status: 'voided',
        audit: ['Voided by Client on Dec 01'],
    },
];

export async function mutateMilestone({
    id,
    patch,
    idempotencyKey,
    flakyMode = true,
    latencyMs = 800,
}) {
    if (idempotencyKey && completedRequests.has(idempotencyKey)) {
        return completedRequests.get(idempotencyKey);
    }

    await new Promise((resolve) => setTimeout(resolve, latencyMs));

    if (flakyMode && Math.random() < 0.3) {
        throw new Error(`Network timeout while updating #${id}. Rolled back.`);
    }

    const result = { id, patch, timestamp: new Date().toLocaleTimeString() };
    if (idempotencyKey) {
        completedRequests.set(idempotencyKey, result);
    }
    return result;
}