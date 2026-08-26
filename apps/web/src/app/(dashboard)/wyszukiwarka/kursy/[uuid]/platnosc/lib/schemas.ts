import { z } from 'zod';

import { COURSE_THEORY_MODES } from '@/lib/course-theory-options';

const acceptedTermsSchema = z.boolean().refine((value) => value, {
    message: 'Zaakceptuj regulamin, aby kontynuować.',
});

const acceptedPolicySchema = z.boolean().refine((value) => value, {
    message: 'Zaakceptuj politykę zwrotów i rezygnacji, aby kontynuować.',
});

const acceptedServiceStartSchema = z.boolean().refine((value) => value, {
    message:
        'Zaakceptuj zgodę na rozpoczęcie szkolenia przed upływem terminu odstąpienia, aby kontynuować.',
});

const paymentScenarioSchema = z.enum(['success', 'failure']);

export const courseCheckoutSchema = z.object({
    acceptedTerms: acceptedTermsSchema,
    acceptedPolicy: acceptedPolicySchema,
    acceptedServiceStart: acceptedServiceStartSchema,
    promotionCode: z.string().trim().max(40).optional(),
});

const selectedServiceAddonSchema = z.object({
    uuid: z.uuid(),
    quantity: z.int().positive(),
});

export const createEnrollmentInputSchema = courseCheckoutSchema.extend({
    courseUuid: z.uuid(),
    selectedInstructorUuid: z.uuid().nullable(),
    selectedServiceAddons: z.array(selectedServiceAddonSchema),
    selectedVariantUuid: z.uuid().nullable(),
    selectedTheoryMode: z.enum(COURSE_THEORY_MODES).nullable(),
    paymentScenario: paymentScenarioSchema.optional(),
});

export type CourseCheckoutInput = z.input<typeof courseCheckoutSchema>;
