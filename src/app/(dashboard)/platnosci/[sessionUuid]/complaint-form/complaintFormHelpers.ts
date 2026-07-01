export const parseRequestedAmount = (value: string) => {
    const normalizedAmount = value.trim().replace(',', '.');

    if (!normalizedAmount) {
        return null;
    }

    // Kwoty sa w calych PLN (nie w groszach), spojnie z maxRequestedAmount
    // i backendem - zadnego skalowania x100.
    return Math.max(0, Math.round(Number(normalizedAmount)));
};

export const isInvalidRequestedAmount = (
    amount: number | null,
    maxRequestedAmount: number,
) =>
    amount !== null &&
    (!Number.isFinite(amount) || amount > maxRequestedAmount);
