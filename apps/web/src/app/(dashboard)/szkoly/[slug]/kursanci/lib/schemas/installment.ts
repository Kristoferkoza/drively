import { z } from 'zod';

import {
    courseInstallmentSchema,
    createCourseInstallmentSummarySchema,
} from '@/lib/course-installments';
import { createRawSchema } from '@/lib/schemas/transforms';
import { WHOLE_ZLOTY_MESSAGE, parseAmountInput } from '@/lib/whole-zloty';

// The instalment schedule the school agreed with the student.
// Money that arrives by transfer or in cash is recorded by the office, this is
// not a payment gateway, it is what was agreed and what is still owed.
const courseInstallmentSummarySchema = createCourseInstallmentSummarySchema(
    courseInstallmentSchema.extend({ note: z.string() }),
).extend({
    // Always false: an overdue instalment warns, it never refuses the lesson.
    blocksScheduling: z.boolean(),
});

export const rawCourseInstallmentSummarySchema = createRawSchema(
    courseInstallmentSummarySchema,
);

export type CourseInstallmentSummary = z.infer<
    typeof courseInstallmentSummarySchema
>;

// Shared between agreeing a new instalment and correcting one.
const installmentFormFieldsSchema = z.object({
    amount: z
        .string()
        .min(1, 'Podaj kwotę raty.')
        .refine(
            (value) => Number.isInteger(parseAmountInput(value)),
            WHOLE_ZLOTY_MESSAGE,
        )
        .refine(
            (value) => parseAmountInput(value) > 0,
            'Kwota raty musi być większa od zera.',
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
            typeof value === 'string' ? parseAmountInput(value) : value,
        z.number().int().positive(),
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
