import { calculateSplit } from './money';

export function computeKpis(items) {
    let totalContractCents = 0;
    let approvedCents = 0;
    let pendingCents = 0;
    let draftCents = 0;
    let voidedCents = 0;
    let alphaOwedCents = 0;
    let devCorpOwedCents = 0;

    let approvedCount = 0;
    let pendingCount = 0;
    let draftCount = 0;
    let voidedCount = 0;

    for (const item of items) {
        if (item.status === 'voided') {
            voidedCents += item.amountCents;
            voidedCount += 1;
            continue;
        }

        totalContractCents += item.amountCents;

        if (item.status === 'approved') {
            approvedCents += item.amountCents;
            approvedCount += 1;
        } else if (item.status === 'pending') {
            pendingCents += item.amountCents;
            pendingCount += 1;
            const split = calculateSplit(item.amountCents, item.clientPct);
            alphaOwedCents += split.clientCents;
            devCorpOwedCents += split.providerCents;
        } else {
            draftCents += item.amountCents;
            draftCount += 1;
        }
    }

    const approvedPct =
        totalContractCents > 0
            ? ((approvedCents / totalContractCents) * 100).toFixed(1)
            : '0.0';

    return {
        totalContractCents,
        approvedCents,
        pendingCents,
        draftCents,
        voidedCents,
        approvedPct,
        alphaOwedCents,
        devCorpOwedCents,
        counts: {
            all: items.length,
            pending: pendingCount,
            approved: approvedCount,
            draft: draftCount,
            voided: voidedCount,
        },
    };
}

export function filterAndSortItems(items, { status, search, sort }) {
    const q = (search || '').trim().toLowerCase();

    const filtered = items.filter((item) => {
        if (status && status !== 'all' && item.status !== status) return false;
        if (
            q &&
            !item.title.toLowerCase().includes(q) &&
            !item.id.toLowerCase().includes(q)
        ) {
            return false;
        }
        return true;
    });

    return [...filtered].sort((a, b) => {
        if (sort === 'amount-desc') return b.amountCents - a.amountCents;
        if (sort === 'amount-asc') return a.amountCents - b.amountCents;
        if (sort === 'date-asc') return a.dueDate.localeCompare(b.dueDate);
        return b.dueDate.localeCompare(a.dueDate);
    });
}