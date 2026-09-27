import { authRoutes } from '@/lib/routes';

// The backend refuses every read until the current terms are accepted, with a code the
// layout and its page (rendered in parallel) must both recognise. Free of `server-only`
// and `next/navigation` so it can be tested; the redirect belongs to the query layer.

export const PENDING_LEGAL_ACCEPTANCE_CODE = 'terms_not_accepted';

/** Where somebody owing an acceptance is sent, from anywhere in the panel. */
export const CONSENT_PATH = authRoutes.consents.format();

/**
 * Whether a refusal asks for an acceptance rather than denying access. Reads the code,
 * never the Polish message, which may change.
 */
export const namesPendingLegalAcceptance = (body: string): boolean => {
    let parsed: unknown;
    try {
        parsed = JSON.parse(body);
    } catch {
        return false;
    }

    return (
        typeof parsed === 'object' &&
        parsed !== null &&
        (parsed as { code?: unknown }).code === PENDING_LEGAL_ACCEPTANCE_CODE
    );
};
