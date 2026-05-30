'use server';

import { z } from 'zod';

import { INVALID_DATA_MESSAGE, UNEXPECTED_SERVER_ERROR } from '@/lib/errors';
import { api } from '@/server';

const paymentScenarioSchema = z.enum(['success', 'failure']);

const createEnrollmentInputSchema = z.object({
    courseUuid: z.uuid(),
    selectedInstructorUuid: z.uuid().nullable(),
    selectedExtraUuids: z.array(z.uuid()),
    acceptedTerms: z.boolean(),
    acceptedPolicy: z.boolean(),
    paymentScenario: paymentScenarioSchema.optional(),
});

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

const apiErrorSchema = z
    .object({
        detail: z.string().optional(),
        non_field_errors: z.array(z.string()).optional(),
        nonFieldErrors: z.array(z.string()).optional(),
        selected_instructor_uuid: z.array(z.string()).optional(),
        selectedInstructorUuid: z.array(z.string()).optional(),
        selected_extra_uuids: z.array(z.string()).optional(),
        selectedExtraUuids: z.array(z.string()).optional(),
        accepted_terms: z.array(z.string()).optional(),
        acceptedTerms: z.array(z.string()).optional(),
        accepted_policy: z.array(z.string()).optional(),
        acceptedPolicy: z.array(z.string()).optional(),
        payment: z.array(z.string()).optional(),
    })
    .passthrough();

export interface CreateEnrollmentResult {
    success: boolean;
    message?: string;
    enrollmentUuid?: string;
    paymentReference?: string;
}

const firstMessage = (
    ...values: Array<string[] | undefined>
): string | null => {
    for (const value of values) {
        const [message] = value ?? [];
        if (message) return message;
    }

    return null;
};

const readApiErrorMessage = async (response: Response): Promise<string> => {
    if (response.status === 401) {
        return 'Zaloguj się, aby zapisać się na kurs.';
    }

    try {
        const raw = await response.json();
        const parsed = apiErrorSchema.safeParse(raw);
        if (!parsed.success) return UNEXPECTED_SERVER_ERROR;

        const data = parsed.data;
        if (data.detail) return data.detail;

        return (
            firstMessage(
                data.non_field_errors,
                data.nonFieldErrors,
                data.selected_instructor_uuid,
                data.selectedInstructorUuid,
                data.selected_extra_uuids,
                data.selectedExtraUuids,
                data.accepted_terms,
                data.acceptedTerms,
                data.accepted_policy,
                data.acceptedPolicy,
                data.payment,
            ) ?? UNEXPECTED_SERVER_ERROR
        );
    } catch {
        return UNEXPECTED_SERVER_ERROR;
    }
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
        selectedExtraUuids,
        acceptedTerms,
        acceptedPolicy,
        paymentScenario,
    } = parsed.data;

    try {
        const response = await api.post(
            `/api/v1/schools/course-offers/${courseUuid}/enroll/`,
            {
                selectedInstructorUuid,
                selectedExtraUuids,
                acceptedTerms,
                acceptedPolicy,
                ...(paymentScenario ? { paymentScenario } : {}),
            },
        );

        if (!response.ok) {
            return {
                success: false,
                message: await readApiErrorMessage(response),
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
