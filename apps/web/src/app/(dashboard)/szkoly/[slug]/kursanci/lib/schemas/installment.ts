import { z } from 'zod';

import {
    createRawSchema,
    dateSchema,
    dateTimeSchema,
} from '@/lib/schemas/transforms';

// The instalment schedule the school agreed with the student.
// Money that arrives by transfer or in cash is recorded by the office, this is
// not a payment gateway, it is what was agreed and what is still owed.
const courseInstallmentSummarySchema = z.object({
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

// Money typed by hand carries thousands separators and a comma decimal mark, both
// stripped before parsing. Exported because the enrolment form takes a price typed
// the same way, and a second copy of this rule would drift.
export const normalizeAmountInput = (value: string) =>
    value.replace(/\s/g, '').replace(',', '.');

// Shared between agreeing a new instalment and correcting one. Amount stays in
// whole złote all the way to the database, and groszy are rejected rather than
// rounded: a schedule 50 gr off what was agreed is worse than a message.
const installmentFormFieldsSchema = z.object({
    amount: z
        .string()
        .min(1, 'Podaj kwotę raty.')
        .refine(
            (value) => Number.isFinite(Number(normalizeAmountInput(value))),
            'Wpisz samą liczbę, np. 1200.',
        )
        .refine(
            (value) => Number(normalizeAmountInput(value)) > 0,
            'Kwota raty musi być większa od zera.',
        )
        .refine(
            (value) => Number.isInteger(Number(normalizeAmountInput(value))),
            'Podaj kwotę w pełnych złotych.',
        ),
    dueOn: z.string().min(1, 'Podaj termin płatności.'),
    note: z.string().max(255).optional(),
});

export const courseInstallmentFormSchema = z
    .object({
        schoolSlug: z.string().min(1),
        courseUuid: z.string().min(1),
    })
    .extend(installmentFormFieldsSchema.shape);

export const courseInstallmentUpdateFormSchema = z
    .object({
        schoolSlug: z.string().min(1),
        courseUuid: z.string().min(1),
        installmentUuid: z.string().min(1),
    })
    .extend(installmentFormFieldsSchema.shape);

// The payload the API accepts, again shared between create and correct.
const installmentPayloadFieldsSchema = z.object({
    amount: z.preprocess(
        (value) =>
            typeof value === 'string' ? normalizeAmountInput(value) : value,
        z.coerce.number().int().positive(),
    ),
    dueOn: z.string().min(1),
    note: z.string().max(255).optional(),
});

export const courseInstallmentCreateSchema = z
    .object({
        schoolSlug: z.string().min(1),
        courseUuid: z.string().min(1),
    })
    .extend(installmentPayloadFieldsSchema.shape);

export type CourseInstallmentCreateInput = z.infer<
    typeof courseInstallmentCreateSchema
>;

export const courseInstallmentUpdateSchema = z
    .object({
        schoolSlug: z.string().min(1),
        courseUuid: z.string().min(1),
        installmentUuid: z.string().min(1),
    })
    .extend(installmentPayloadFieldsSchema.shape);

export type CourseInstallmentUpdateInput = z.infer<
    typeof courseInstallmentUpdateSchema
>;

// What identifies a single instalment for the school/course/instalment
// operations that need nothing else: marking a payment, undoing one, and
// deleting the row.
export const courseInstallmentTargetSchema = z.object({
    schoolSlug: z.string().min(1),
    courseUuid: z.string().min(1),
    installmentUuid: z.string().min(1),
});

export type CourseInstallmentTargetInput = z.infer<
    typeof courseInstallmentTargetSchema
>;
