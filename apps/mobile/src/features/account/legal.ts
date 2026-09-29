import { WEB_URL } from '@/lib/env';

// The app opens the legal documents in the browser rather than rendering them, so it
// cannot know which version it showed. The backend sends the current version and the
// acceptance carries it back; hardcoding would register consent to a different text.
const LEGAL_DOCUMENT_KEYS = ['terms', 'privacy'] as const;
export type LegalDocumentKey = (typeof LEGAL_DOCUMENT_KEYS)[number];

const LEGAL_DOCUMENT_TITLES: Record<LegalDocumentKey, string> = {
    terms: 'regulamin',
    privacy: 'polityka prywatności',
};

const LEGAL_DOCUMENT_PATHS: Record<LegalDocumentKey, string> = {
    terms: '/regulamin',
    privacy: '/polityka-prywatnosci',
};

export interface PendingLegalDocument {
    key: LegalDocumentKey;
    title: string;
    version: string;
    url: string;
}

export interface LegalDocumentLink {
    key: LegalDocumentKey;
    title: string;
    url: string;
}

// The current documents, always reachable, not gated by pending acceptance:
// `describePendingLegalDocuments` goes silent once nothing is pending, and the
// settings link has to work anyway (App Store 5.1.1, Google Play User Data).
export const LEGAL_DOCUMENT_LINKS: LegalDocumentLink[] =
    LEGAL_DOCUMENT_KEYS.map((key) => ({
        key,
        title: LEGAL_DOCUMENT_TITLES[key],
        url: `${WEB_URL}${LEGAL_DOCUMENT_PATHS[key]}`,
    }));

// A key the backend knows and this build cannot open is dropped, as is a
// document with no current version: collecting consent for a text nobody can
// read is worse than waiting for a newer build, and the server refuses it.
export const describePendingLegalDocuments = (
    pending: readonly string[],
    versions: Readonly<Record<string, string>>,
): PendingLegalDocument[] =>
    LEGAL_DOCUMENT_KEYS.flatMap((key) => {
        const version = versions[key];
        return pending.includes(key) && version
            ? [
                  {
                      key,
                      title: LEGAL_DOCUMENT_TITLES[key],
                      version,
                      url: `${WEB_URL}${LEGAL_DOCUMENT_PATHS[key]}`,
                  },
              ]
            : [];
    });
