export interface InstallmentScheduleSummary {
    /** Sum of every instalment amount in the schedule, whole zł. */
    sum: number;
    /**
     * `totalPrice - sum`. Positive: the schedule falls short of the price.
     * Negative: the schedule adds up to more than the price.
     */
    difference: number;
    /** Whether the schedule sums exactly to the course price. */
    coversPrice: boolean;
}

/**
 * QA-WEB-023: the contract used to print the course price and the instalment
 * schedule as two independent blocks, so a schedule that did not sum to the
 * price passed unnoticed by both the panel and the printed document. The
 * schedule is agreed one instalment at a time (`add_installment` only checks
 * that a single amount is positive), so nothing upstream guarantees the total
 * matches the price; the contract has to name the gap itself.
 */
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
