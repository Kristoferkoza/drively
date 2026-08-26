'use server';

import { z } from 'zod';

import { parseApiErrorMessage } from '@/lib/api-errors';
import { INVALID_DATA_MESSAGE, UNEXPECTED_SERVER_ERROR } from '@/lib/errors';
import { api } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';

import { createEnrollmentInputSchema } from './schemas';

const enrollmentResponseSchema = z.object({
    enrollment: z.object({
        uuid: z.uuid(),
    }),
    totalPrice: z.coerce.number().int().nonnegative(),
    payment: z
        .object({
            status: z.string().nullable(),
            providerReference: z.string(),
        })
        .optional(),
});

interface CreateEnrollmentResult {
    success: boolean;
    message?: string;
    enrollmentUuid?: string;
    paymentReference?: string;
}

const getEnrollmentErrorMessage = async (
    response: Response,
): Promise<string> => {
    if (response.status === 401) {
        return 'Zaloguj się, aby zapisać się na kurs.';
    }

    return parseApiErrorMessage(response, UNEXPECTED_SERVER_ERROR);
};

export const createCourseEnrollmentAction = async (
    input: unknown,
): Promise<CreateEnrollmentResult> => {
    const parsed = createEnrollmentInputSchema.safeParse(input);
    if (!parsed.success) {
        return {
            success: false,
            message: INVALID_DATA_MESSAGE,
        };
    }

    const {
        courseUuid,
        selectedInstructorUuid,
        selectedServiceAddons,
        selectedVariantUuid,
        selectedTheoryMode,
        acceptedTerms,
        acceptedPolicy,
        acceptedServiceStart,
        paymentScenario,
        promotionCode,
    } = parsed.data;

    try {
        const response = await api.post(
            schoolsApiPaths.courseOfferEnrollment.format({ courseUuid }),
            {
                selectedInstructorUuid,
                selectedServiceAddons,
                selectedVariantUuid,
                selectedTheoryMode,
                acceptedTerms,
                acceptedPolicy,
                acceptedServiceStart,
                ...(promotionCode ? { promotionCode } : {}),
                ...(paymentScenario ? { paymentScenario } : {}),
            },
        );

        if (!response.ok) {
            return {
                success: false,
                message: await getEnrollmentErrorMessage(response),
            };
        }

        const raw = await response.json();
        const enrollment = enrollmentResponseSchema.parse(raw);

        return {
            success: true,
            enrollmentUuid: enrollment.enrollment.uuid,
            paymentReference: enrollment.payment?.providerReference,
        };
    } catch {
        return {
            success: false,
            message: UNEXPECTED_SERVER_ERROR,
        };
    }
};
