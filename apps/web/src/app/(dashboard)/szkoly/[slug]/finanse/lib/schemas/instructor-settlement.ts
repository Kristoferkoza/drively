import { z } from 'zod';

import { formatMoney } from '@/lib/formatters/money';
import { createRawSchema, dateSchema } from '@/lib/schemas/transforms';
import { formatCountPl } from '@/utils/pluralize-pl';

// Hours per instructor for a period. Amounts arrive only when the
// reader may see money, the backend decides, the panel renders.
const instructorSettlementsSchema = z.object({
    dateFrom: dateSchema,
    dateTo: dateSchema,
    showAmounts: z.boolean(),
    rows: z.array(
        z.object({
            instructorUuid: z.string(),
            instructorName: z.string(),
            lessonCount: z.number(),
            hours: z.string(),
            hourlyRate: z.number().nullable(),
            amount: z.number().nullable(),
            rateMissing: z.boolean(),
        }),
    ),
    totalHours: z.string(),
    // Null when no row has a rate: the amount is unknown, not zero.
    totalAmount: z.number().nullable(),
    missingRateCount: z.number().int().nonnegative(),
});

export const rawInstructorSettlementsSchema = createRawSchema(
    instructorSettlementsSchema,
);

export type InstructorSettlements = z.infer<typeof instructorSettlementsSchema>;

type SettlementTotalAmount = {
    // Beside the hours in the total badge; null when there is no amount to state.
    amount: string | null;
    // Why the amount is partial or absent, said under the card title.
    note: string | null;
};

export const describeSettlementTotalAmount = ({
    showAmounts,
    totalAmount,
    missingRateCount,
}: InstructorSettlements): SettlementTotalAmount => {
    if (!showAmounts) return { amount: null, note: null };
    if (totalAmount === null) {
        return {
            amount: null,
            note: 'Suma kwot nieznana: żaden instruktor nie ma ustalonej stawki.',
        };
    }
    if (missingRateCount === 0) {
        return { amount: formatMoney(totalAmount), note: null };
    }
    const unpriced = formatCountPl(missingRateCount, {
        one: 'instruktor',
        few: 'instruktorów',
        many: 'instruktorów',
    });
    return {
        amount: formatMoney(totalAmount),
        note: `Suma częściowa: ${unpriced} bez ustalonej stawki nie wchodzi do kwoty.`,
    };
};
