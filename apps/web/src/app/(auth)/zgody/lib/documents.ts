import { legalRoutes } from '@/lib/routes';

import { privacyPolicyMeta } from '../../../(landing)/polityka-prywatnosci/lib/content';
import { termsMeta } from '../../../(landing)/regulamin/lib/content';

/** The document keys the backend uses (`apps/users/legal.py`). */
export type LegalDocumentKey = 'terms' | 'privacy';

export interface PendingLegalDocument {
    key: LegalDocumentKey;
    /** The accusative the screen's sentences need: Polish grammar, not a lower-cased title. */
    accusativeTitle: string;
    version: string;
    updatedAt: string;
    href: string;
}

// The version comes from the document itself: the acceptance carries what the
// person was shown and the backend refuses a stale one, so reading the number
// from anywhere else would make that check meaningless.
const DOCUMENTS: readonly PendingLegalDocument[] = [
    {
        key: 'terms',
        accusativeTitle: 'regulamin',
        version: termsMeta.version,
        updatedAt: termsMeta.updatedAt,
        href: legalRoutes.terms.format(),
    },
    {
        key: 'privacy',
        accusativeTitle: 'politykę prywatności',
        version: privacyPolicyMeta.version,
        updatedAt: privacyPolicyMeta.updatedAt,
        href: legalRoutes.privacy.format(),
    },
];

// A key the backend knows and this build does not means an older bundle. Dropping
// it is the safe half: the gate keeps sending the person here until the newer
// bundle arrives, rather than accepting something nobody read.
export const describePendingDocuments = (
    pending: readonly string[],
): PendingLegalDocument[] =>
    DOCUMENTS.filter((document) => pending.includes(document.key));
