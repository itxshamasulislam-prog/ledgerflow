export function ledgerReducer(state, action) {
    switch (action.type) {
        case 'OPTIMISTIC_UPDATE': {
            const { id, patch, reqId, logEntry } = action.payload;
            const items = state.items.map((item) => {
                if (item.id !== id) return item;
                return {
                    ...item,
                    ...patch,
                    _syncing: true,
                    _error: null,
                    _latestReqId: reqId,
                    audit: [logEntry, ...(item.audit || [])],
                };
            });
            return { ...state, items };
        }

        case 'COMMIT_UPDATE': {
            const { id, reqId, timestamp } = action.payload;
            const items = state.items.map((item) => {
                if (item.id !== id || item._latestReqId !== reqId) return item;
                return {
                    ...item,
                    _syncing: false,
                    _error: null,
                    audit: [`Confirmed by API at ${timestamp}`, ...(item.audit || [])],
                };
            });
            return { ...state, items };
        }

        case 'ROLLBACK_UPDATE': {
            const { id, reqId, previousSnapshot, errorMsg } = action.payload;
            const items = state.items.map((item) => {
                if (item.id !== id || item._latestReqId !== reqId) return item;
                return {
                    ...previousSnapshot,
                    _syncing: false,
                    _error: errorMsg,
                    audit: [`Rollback applied: ${errorMsg}`, ...(item.audit || [])],
                };
            });
            return { ...state, items };
        }

        case 'ADD_ITEM':
            return { ...state, items: [action.payload, ...state.items] };

        default:
            return state;
    }
}