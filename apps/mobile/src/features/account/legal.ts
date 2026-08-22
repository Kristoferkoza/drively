import { WEB_URL } from '@/lib/env';

/**
 * Re-consent on mobile (L26-MOB-A04).
 *
 * The app does not render the legal documents, it opens them in the browser
 * (owner's decision 2026-08-11), so it cannot know which version it displayed.
 * The backend therefore sends the current version of each document next to the
 * list of documents the account still owes, and the acceptance carries that
 * number back. Hardcoding it here is exactly the mistake the server side check
 * exists to catch: the screen would promise one text and register consent to
 * another.
 */
const LEGAL_DOCUMENT_TITLES: Record<string, string> = {
    terms: 'regulamin',
    privacy: 'polityka prywatności',
};

const LEGAL_DOCUMENT_PATHS: Record<string, string> = {
    terms: '/regulamin',
    privacy: '/polityka-prywatnosci',
};

export interface PendingLegalDocument {
    key: string;
    title: string;
    version: string;
    url: string;
}

export interface LegalDocumentLink {
    key: string;
    title: string;
    url: string;
}

/**
 * The current documents, always reachable, not gated by pending acceptance.
 *
 * `describePendingLegalDocuments` below only returns a document the account
 * still owes, so it goes silent once nothing is pending; a permanent settings
 * link needs the two documents regardless of acceptance state (QA-STORE-002,
 * App Store 5.1.1, Google Play User Data).
 */
export const LEGAL_DOCUMENT_LINKS: LegalDocumentLink[] = [
    'terms',
    'privacy',
].map((key) => ({
    key,
    title: LEGAL_DOCUMENT_TITLES[key],
    url: `${WEB_URL}${LEGAL_DOCUMENT_PATHS[key]}`,
}));

/**
 * The documents to ask about, in a fixed order, with the version to send.
 *
 * A key the backend knows and this build cannot open is dropped: the gate keeps
 * sending the person here until a newer build arrives, which is safer than
 * collecting consent for a document nobody could read. A document with no
 * current version is dropped for the same reason, because the acceptance would
 * be refused anyway.
 */
export const describePendingLegalDocuments = (
    pending: readonly string[],
    versions: Readonly<Record<string, string>>,
): PendingLegalDocument[] =>
    ['terms', 'privacy']
        .filter((key) => pending.includes(key) && Boolean(versions[key]))
        .map((key) => ({
            key,
            title: LEGAL_DOCUMENT_TITLES[key],
            version: versions[key],
            url: `${WEB_URL}${LEGAL_DOCUMENT_PATHS[key]}`,
        }));
