export interface InstallmentScheduleSummary {
    /** Sum of every instalment amount in the schedule, whole zł. */
    sum: number;
    /** `totalPrice - sum`. Positive means the schedule falls short of the price. */
    difference: number;
    /** Whether the schedule sums exactly to the course price. */
    coversPrice: boolean;
}

// The schedule is agreed one instalment at a time and the backend only checks
// that a single amount is positive, so nothing upstream guarantees the total
// matches the price: the contract has to name the gap itself.
export const summarizeInstallmentSchedule = (
    totalPrice: number,
    installments: readonly { amount: number }[],
): InstallmentScheduleSummary => {
    const sum = installments.reduce(
        (total, installment) => total + installment.amount,
        0,
    );

    return {
        sum,
        difference: totalPrice - sum,
        coversPrice: sum === totalPrice,
    };
};
