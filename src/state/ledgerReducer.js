function buildRollbackDiff(previousSnapshot, failedPatch) {
    if (!failedPatch) return [];
    const diffs = [];

    if (
        Object.prototype.hasOwnProperty.call(failedPatch, 'status') &&
        previousSnapshot.status !== failedPatch.status
    ) {
        diffs.push(
            `status: ${failedPatch.status} ← ${previousSnapshot.status}`
        );
    }

    if (
        Object.prototype.hasOwnProperty.call(failedPatch, 'clientPct') &&
        previousSnapshot.clientPct !== failedPatch.clientPct
    ) {
        diffs.push(
            `clientPct: ${failedPatch.clientPct}% ← ${previousSnapshot.clientPct}%`
        );
    }

    if (
        Object.prototype.hasOwnProperty.call(failedPatch, 'amountCents') &&
        previousSnapshot.amountCents !== failedPatch.amountCents
    ) {
        diffs.push(
            `amountCents: ${failedPatch.amountCents} ← ${previousSnapshot.amountCents}`
        );
    }

    return diffs;
}

export function ledgerReducer(state, action) {
    switch (action.type) {
        case 'ADD_ITEM': {
            return {
                ...state,
                items: [action.payload, ...state.items],
            };
        }

        case 'OPTIMISTIC_UPDATE': {
            const { id, patch, reqId, logEntry } = action.payload;
            return {
                ...state,
                items: state.items.map((item) => {
                    if (item.id !== id) return item;
                    return {
                        ...item,
                        ...patch,
                        _syncing: true,
                        _error: null,
                        _latestReqId: reqId,
                        audit: [logEntry, ...(item.audit || [])],
                    };
                }),
            };
        }

        case 'COMMIT_UPDATE': {
            const { id, reqId, timestamp } = action.payload;
            return {
                ...state,
                items: state.items.map((item) => {
                    if (item.id !== id) return item;
                    if (item._latestReqId && item._latestReqId !== reqId) {
                        return item;
                    }
                    return {
                        ...item,
                        _syncing: false,
                        _error: null,
                        _lastRollbackDiff: null,
                        audit: [`Committed at ${timestamp}`, ...(item.audit || [])],
                    };
                }),
            };
        }

        case 'ROLLBACK_UPDATE': {
            const {
                id,
                reqId,
                previousSnapshot,
                failedPatch,
                errorMsg,
                aborted = false,
            } = action.payload;

            return {
                ...state,
                items: state.items.map((item) => {
                    if (item.id !== id) return item;
                    if (item._latestReqId && item._latestReqId !== reqId) {
                        return item;
                    }

                    const diffs = aborted
                        ? []
                        : buildRollbackDiff(previousSnapshot, failedPatch);
                    const diffSummary = diffs.length ? ` (${diffs.join(', ')})` : '';

                    return {
                        ...previousSnapshot,
                        _syncing: false,
                        _error: aborted ? null : errorMsg,
                        _lastRollbackDiff: diffs,
                        audit: [
                            aborted
                                ? 'Superseded by newer queued mutation'
                                : `Rollback: ${errorMsg}${diffSummary}`,
                            ...(previousSnapshot.audit || []),
                        ],
                    };
                }),
            };
        }

        default:
            return state;
    }
}