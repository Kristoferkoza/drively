import { z } from 'zod';

import {
    createRawSchema,
    dateSchema,
    dateTimeSchema,
} from '@/lib/schemas/transforms';

// L26-FIN-02: the instalment schedule the school agreed with the student.
// Money that arrives by transfer or in cash is recorded by the office — this is
// not a payment gateway, it is what was agreed and what is still owed.
export const courseInstallmentSummarySchema = z.object({
    installments: z.array(
        z.object({
            uuid: z.string(),
            amount: z.number(),
            dueOn: dateSchema,
            paidAt: dateTimeSchema.nullable(),
            note: z.string(),
            isPaid: z.boolean(),
            isOverdue: z.boolean(),
        }),
    ),
    totalAmount: z.number(),
    paidAmount: z.number(),
    outstandingAmount: z.number(),
    overdueCount: z.number(),
    overdueAmount: z.number(),
    // Always false: an overdue instalment warns, it never refuses the lesson.
    blocksScheduling: z.boolean(),
});

export const rawCourseInstallmentSummarySchema = createRawSchema(
    courseInstallmentSummarySchema,
);

export type CourseInstallmentSummary = z.infer<
    typeof courseInstallmentSummarySchema
>;

// What the dialog collects. Amount arrives as text because that is what an
// input gives us; the action turns złote into grosze.
export const courseInstallmentFormSchema = z.object({
    schoolSlug: z.string().min(1),
    courseUuid: z.string().min(1),
    amount: z
        .string()
        .min(1, 'Podaj kwotę raty.')
        .refine(
            (value) => Number(value.replace(',', '.')) > 0,
            'Kwota raty musi być większa od zera.',
        ),
    dueOn: z.string().min(1, 'Podaj termin płatności.'),
    note: z.string().max(255).optional(),
});

export const courseInstallmentCreateSchema = z.object({
    schoolSlug: z.string().min(1),
    courseUuid: z.string().min(1),
    amount: z.coerce.number().positive(),
    dueOn: z.string().min(1),
    note: z.string().max(255).optional(),
});

export type CourseInstallmentCreateInput = z.infer<
    typeof courseInstallmentCreateSchema
>;

export const courseInstallmentPaymentSchema = z.object({
    schoolSlug: z.string().min(1),
    courseUuid: z.string().min(1),
    installmentUuid: z.string().min(1),
});

export type CourseInstallmentPaymentInput = z.infer<
    typeof courseInstallmentPaymentSchema
>;
