import { z } from 'zod';

const acceptedTermsSchema = z.boolean().refine((value) => value, {
    message: 'Zaakceptuj regulamin, aby kontynuować.',
});

const acceptedPolicySchema = z.boolean().refine((value) => value, {
    message: 'Zaakceptuj politykę zwrotów i rezygnacji, aby kontynuować.',
});

export const paymentScenarioSchema = z.enum(['success', 'failure']);

export const courseCheckoutSchema = z.object({
    acceptedTerms: acceptedTermsSchema,
    acceptedPolicy: acceptedPolicySchema,
    promotionCode: z.string().trim().max(40).optional(),
});

export const createEnrollmentInputSchema = courseCheckoutSchema.extend({
    courseUuid: z.uuid(),
    selectedInstructorUuid: z.uuid().nullable(),
    selectedExtraUuids: z.array(z.uuid()),
    selectedVariantUuid: z.uuid().nullable(),
    paymentScenario: paymentScenarioSchema.optional(),
});

export type CourseCheckoutInput = z.input<typeof courseCheckoutSchema>;
export type CreateEnrollmentInput = z.input<typeof createEnrollmentInputSchema>;
