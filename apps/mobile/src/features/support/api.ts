import Constants from 'expo-constants';

import { apiFetch } from '@/lib/api/client';

export function createSupportReport(body: {
    subject: string;
    message: string;
}): Promise<unknown> {
    return apiFetch('/api/v1/support/reports/', {
        method: 'POST',
        body: {
            ...body,
            surface: 'MOBILE',
            appVersion: Constants.expoConfig?.version ?? '',
        },
    });
}
