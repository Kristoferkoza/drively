'use server';

import { responseSucceeded, runMutationAction } from '@/lib/actions';
import { INVALID_DATA_MESSAGE, UNEXPECTED_SERVER_ERROR } from '@/lib/errors';
import type { FormState } from '@/types/form-state';

import { schoolLeadGateway } from './gateway';
import {
    collectLeadInterests,
    normalizeLeadSource,
    schoolLeadSchema,
} from './schemas';

const TOO_MANY_REQUESTS = 429;

export const submitSchoolLead = async (
    _prev: FormState,
    formData: FormData,
): Promise<FormState> => {
    const parsed = schoolLeadSchema.safeParse({
        schoolName: formData.get('schoolName') ?? '',
        city: formData.get('city') ?? '',
        cityOther: formData.get('cityOther') ?? '',
        contactName: formData.get('contactName') ?? '',
        phone: formData.get('phone') ?? '',
        email: formData.get('email') ?? '',
        instructorCount: formData.get('instructorCount') ?? '',
        interestMoreStudents: formData.get('interestMoreStudents') === 'true',
        interestSchoolSystem: formData.get('interestSchoolSystem') === 'true',
        interestOnlinePayments:
            formData.get('interestOnlinePayments') === 'true',
        interestOther: formData.get('interestOther') === 'true',
        contactConsent: formData.get('contactConsent') === 'true',
        marketingConsent: formData.get('marketingConsent') === 'true',
    });

    if (!parsed.success) {
        return {
            success: false,
            message: parsed.error.issues[0]?.message ?? INVALID_DATA_MESSAGE,
        };
    }

    // Bot honeypot: a field hidden from humans. We respond with success
    // because a bot told about a failure would simply retry without this field.
    if (String(formData.get('website') ?? '').trim()) {
        return { success: true };
    }

    return runMutationAction({
        logLabel: 'submitSchoolLead',
        mutate: () =>
            schoolLeadGateway({
                schoolName: parsed.data.schoolName,
                city: parsed.data.city,
                cityOther: parsed.data.cityOther,
                contactName: parsed.data.contactName,
                phone: parsed.data.phone,
                email: parsed.data.email,
                instructorCount: parsed.data.instructorCount,
                interests: collectLeadInterests(parsed.data),
                contactConsent: parsed.data.contactConsent,
                marketingConsent: parsed.data.marketingConsent,
                source: normalizeLeadSource(formData.get('source')),
            }),
        isSuccess: responseSucceeded,
        failure: (response) => ({
            success: false,
            message:
                response.status === TOO_MANY_REQUESTS
                    ? 'Za dużo zgłoszeń z tego adresu. Spróbuj później.'
                    : UNEXPECTED_SERVER_ERROR,
        }),
        success: () => ({ success: true }),
    });
};
