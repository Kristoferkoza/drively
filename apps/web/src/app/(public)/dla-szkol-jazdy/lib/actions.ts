'use server';

import { INVALID_DATA_MESSAGE, UNEXPECTED_SERVER_ERROR } from '@/lib/errors';
import type { FormState } from '@/types/formState';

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

    // Pułapka na boty: pole ukryte przed człowiekiem. Odpowiadamy sukcesem, bo
    // bot poinformowany o porażce po prostu spróbuje ponownie bez tego pola.
    if (String(formData.get('website') ?? '').trim()) {
        return { success: true };
    }

    try {
        const response = await schoolLeadGateway({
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
        });

        if (response.status === TOO_MANY_REQUESTS) {
            return {
                success: false,
                message: 'Za dużo zgłoszeń z tego adresu. Spróbuj później.',
            };
        }

        if (!response.ok) {
            return { success: false, message: UNEXPECTED_SERVER_ERROR };
        }

        return { success: true };
    } catch {
        return { success: false, message: UNEXPECTED_SERVER_ERROR };
    }
};
