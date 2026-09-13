import { authRoutes } from '@/lib/routes';

// The backend refuses every read until the account has accepted the current
// terms and privacy policy, and says so with a machine-readable code
// (`apps/backend/apps/users/permissions.py`). The dashboard layout redirects on
// the same state, but in the App Router a layout and its page render in
// parallel, so whichever of the two answers first decides what the reader sees:
// once the consent screen, once a render error.
//
// Kept free of `server-only` and of `next/navigation` so the recognition can be
// exercised directly; the redirect itself belongs to the query layer.

export const PENDING_LEGAL_ACCEPTANCE_CODE = 'terms_not_accepted';

/** Where somebody owing an acceptance is sent, from anywhere in the panel. */
export const CONSENT_PATH = authRoutes.consents.format();

/**
 * Whether a refusal is the backend asking for an acceptance rather than denying
 * access.
 *
 * Reads the code, never the message: the message is Polish product copy and
 * changing it must not turn this back into an error screen.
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
