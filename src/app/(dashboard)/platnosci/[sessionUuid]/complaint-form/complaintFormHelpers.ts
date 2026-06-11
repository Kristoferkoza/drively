export const parseRequestedAmount = (value: string) => {
    const normalizedAmount = value.trim().replace(',', '.');

    if (!normalizedAmount) {
        return null;
    }

    return Math.max(0, Math.round(Number(normalizedAmount) * 100));
};

export const isInvalidRequestedAmount = (
    amount: number | null,
    maxRequestedAmount: number,
) =>
    amount !== null &&
    (!Number.isFinite(amount) || amount > maxRequestedAmount);
