export const toCents = (dollars) => Math.round(Number(dollars || 0) * 100);

export const formatUSD = (cents) =>
    new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
    }).format((cents || 0) / 100);

/**
 * Splits `amountCents` between Client and Provider based on `clientPct` (0-100).
 * Assigns any rounding remainder cent to the Client so shares always sum to total.
 */
export function calculateSplit(amountCents, clientPct = 60) {
    const clampedPct = Math.max(0, Math.min(100, Number(clientPct) || 0));
    const providerPct = 100 - clampedPct;
    const rawClient = Math.floor((amountCents * clampedPct) / 100);
    const rawProvider = Math.floor((amountCents * providerPct) / 100);
    const remainder = amountCents - (rawClient + rawProvider);

    return {
        clientCents: rawClient + remainder,
        providerCents: rawProvider,
        clientPct: clampedPct,
        providerPct,
        remainderCents: remainder,
    };
}