import 'server-only';

import { parseApiErrorMessage } from '@/lib/api-errors';
import { INVALID_DATA_MESSAGE } from '@/lib/errors';
import { backendFetch } from '@/server';

// The page asks before it shows the form. Only the backend refusing the link (400)
// hides the form; a busy or unreachable backend leaves the decision to the submit.
export const getSetPasswordLinkRejection = async (
    path: string,
    link: { uid: string; token: string },
): Promise<string | null> => {
    try {
        const response = await backendFetch(path, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(link),
            cache: 'no-store',
        });
        if (response.status !== 400) return null;
        return await parseApiErrorMessage(response, INVALID_DATA_MESSAGE);
    } catch {
        return null;
    }
};
