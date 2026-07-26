import { z } from 'zod';

import { createRawSchema, dateSchema } from '@/lib/schemas/transforms';

// L26-FIN-03: hours per instructor for a period. Amounts arrive only when the
// reader may see money — the backend decides, the panel renders.
export const instructorSettlementsSchema = z.object({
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
    totalAmount: z.number().nullable(),
});

export const rawInstructorSettlementsSchema = createRawSchema(
    instructorSettlementsSchema,
);

export type InstructorSettlements = z.infer<typeof instructorSettlementsSchema>;
