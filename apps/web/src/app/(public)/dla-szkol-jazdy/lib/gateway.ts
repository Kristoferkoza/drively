import { getInternalApiUrl } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';

export interface SchoolLeadApiPayload {
    schoolName: string;
    city: string;
    cityOther: string;
    contactName: string;
    phone: string;
    email: string;
    instructorCount: string;
    interests: string[];
    contactConsent: boolean;
    marketingConsent: boolean;
    source: string;
}

export const schoolLeadGateway = (
    payload: SchoolLeadApiPayload,
): Promise<Response> => {
    return fetch(
        new URL(
            schoolsApiPaths.publicSchoolLeads.format(),
            getInternalApiUrl(),
        ).toString(),
        {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
            cache: 'no-store',
        },
    );
};
