export const parseRequestedAmount = (value: string) => {
    const normalizedAmount = value.trim().replace(',', '.');

    if (!normalizedAmount) {
        return null;
    }

    // Amounts are in whole PLN (not grosz), consistent with maxRequestedAmount
    // and the backend - no x100 scaling.
    return Math.max(0, Math.round(Number(normalizedAmount)));
};

export const isInvalidRequestedAmount = (
    amount: number | null,
    maxRequestedAmount: number,
) =>
    amount !== null &&
    (!Number.isFinite(amount) || amount > maxRequestedAmount);
