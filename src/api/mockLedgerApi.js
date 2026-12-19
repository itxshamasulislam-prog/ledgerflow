export const INITIAL_MILESTONES = [
    {
        id: 'MS-101',
        title: 'Architecture & Integer-Cent Ledger Spec',
        amountCents: 1200000,
        dueDate: '2026-12-10',
        clientPct: 60,
        status: 'approved',
        audit: ['Approved on 2026-12-10'],
    },
    {
        id: 'MS-102',
        title: 'Escrow Smart Contract & Webhook Guard',
        amountCents: 1850000,
        dueDate: '2026-12-22',
        clientPct: 60,
        status: 'pending',
        audit: ['Submitted for client approval'],
    },
    {
        id: 'MS-103',
        title: 'Multi-Party Split Reconciliation UI',
        amountCents: 950000,
        dueDate: '2027-01-08',
        clientPct: 60,
        status: 'draft',
        audit: ['Draft initialized'],
    },
    {
        id: 'MS-104',
        title: 'Legacy CSV Importer (Superseded)',
        amountCents: 420000,
        dueDate: '2026-11-28',
        clientPct: 60,
        status: 'voided',
        audit: ['Voided prior to settlement'],
    },
];

export function mutateMilestone({
    id,
    patch,
    idempotencyKey,
    flakyMode = true,
    signal,
}) {
    return new Promise((resolve, reject) => {
        const startedAt = performance.now();
        const timer = setTimeout(() => {
            if (signal?.aborted) {
                reject(new DOMException('Mutation aborted', 'AbortError'));
                return;
            }

            const latencyMs = Math.round(performance.now() - startedAt);
            const shouldFail = flakyMode && Math.random() < 0.3;

            if (shouldFail) {
                const err = new Error('Simulated 503 network timeout (rolled back)');
                err.code = 'MOCK_FLAKY_503';
                err.latencyMs = latencyMs;
                err.idempotencyKey = idempotencyKey;
                reject(err);
                return;
            }

            resolve({
                id,
                patch,
                idempotencyKey,
                latencyMs,
                timestamp: new Date().toLocaleTimeString(),
            });
        }, 800);

        signal?.addEventListener(
            'abort',
            () => {
                clearTimeout(timer);
                reject(new DOMException('Mutation aborted', 'AbortError'));
            },
            { once: true }
        );
    });
}