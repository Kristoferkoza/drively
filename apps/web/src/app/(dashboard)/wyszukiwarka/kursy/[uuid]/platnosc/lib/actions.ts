'use server';

import { z } from 'zod';

import { responseSucceeded, runMutationAction } from '@/lib/actions';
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
        selectedServiceAddons,
        selectedVariantUuid,
        selectedTheoryMode,
        acceptedTerms,
        acceptedPolicy,
        acceptedServiceStart,
        paymentScenario,
        promotionCode,
    } = parsed.data;

    return runMutationAction({
        logLabel: 'createCourseEnrollmentAction',
        mutate: () =>
            api.post(
                schoolsApiPaths.courseOfferEnrollment.format({ courseUuid }),
                {
                    selectedServiceAddons,
                    selectedVariantUuid,
                    selectedTheoryMode,
                    acceptedTerms,
                    acceptedPolicy,
                    acceptedServiceStart,
                    ...(promotionCode ? { promotionCode } : {}),
                    ...(paymentScenario ? { paymentScenario } : {}),
                },
            ),
        isSuccess: responseSucceeded,
        failure: async (response) => ({
            success: false,
            message: await getEnrollmentErrorMessage(response),
        }),
        success: async (response) => {
            const enrollment = enrollmentResponseSchema.parse(
                await response.json(),
            );

            return {
                success: true,
                enrollmentUuid: enrollment.enrollment.uuid,
                paymentReference: enrollment.payment?.providerReference,
            };
        },
    });
};
