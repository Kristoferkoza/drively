'use server';

import { responseSucceeded, runMutationAction } from '@/lib/actions';
import { INVALID_DATA_MESSAGE, UNEXPECTED_SERVER_ERROR } from '@/lib/errors';
import { backendFetch } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';
import type { FormState } from '@/types/form-state';

import { studentInquirySchema } from './schemas';

const TOO_MANY_REQUESTS = 429;

/** Send one learner inquiry to one school. */
export const submitStudentInquiry = async (
    _prev: FormState,
    formData: FormData,
): Promise<FormState> => {
    const parsed = studentInquirySchema.safeParse({
        schoolUuid: formData.get('schoolUuid') ?? '',
        name: formData.get('name') ?? '',
        category: formData.get('category') ?? '',
        courseOfferUuid: formData.get('courseOfferUuid') ?? '',
        phone: formData.get('phone') ?? '',
        email: formData.get('email') ?? '',
        message: formData.get('message') ?? '',
    });

    if (!parsed.success) {
        return {
            success: false,
            message: parsed.error.issues[0]?.message ?? INVALID_DATA_MESSAGE,
        };
    }

    // Bot honeypot: a field hidden from humans. We answer success because a bot
    // told about a failure would simply retry without this field.
    if (String(formData.get('website') ?? '').trim()) {
        return { success: true };
    }

    return runMutationAction({
        logLabel: 'submitStudentInquiry',
        mutate: () =>
            backendFetch(
                schoolsApiPaths.publicStudentLeads.format({
                    schoolUuid: parsed.data.schoolUuid,
                }),
                {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        name: parsed.data.name,
                        category: parsed.data.category,
                        // Sent only when it exists: null would be a claim, an
                        // absent key is the honest "this is a plain question".
                        ...(parsed.data.courseOfferUuid
                            ? { courseOfferUuid: parsed.data.courseOfferUuid }
                            : {}),
                        phone: parsed.data.phone,
                        email: parsed.data.email,
                        message: parsed.data.message,
                    }),
                    cache: 'no-store',
                },
            ),
        isSuccess: responseSucceeded,
        failure: (response) => ({
            success: false,
            message:
                response.status === TOO_MANY_REQUESTS
                    ? 'Za dużo zapytań z tego adresu. Spróbuj później.'
                    : UNEXPECTED_SERVER_ERROR,
        }),
        success: () => ({ success: true }),
    });
};
