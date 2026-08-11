import { legalRoutes } from '@/lib/routes';

import { privacyPolicyMeta } from '../../../(landing)/polityka-prywatnosci/lib/content';
import { termsMeta } from '../../../(landing)/regulamin/lib/content';

/** The document keys the backend uses (`apps/users/legal.py`). */
export type LegalDocumentKey = 'terms' | 'privacy';

export interface PendingLegalDocument {
    key: LegalDocumentKey;
    title: string;
    version: string;
    updatedAt: string;
    href: string;
}

/**
 * Version and title come from the document itself, not from a copy kept here.
 *
 * The acceptance carries the version the person was shown, and the backend
 * refuses it when that differs from the current one. Reading the number from
 * anywhere other than the rendered document would make that check meaningless:
 * the screen would promise one text and register consent to another.
 */
const DOCUMENTS: readonly PendingLegalDocument[] = [
    {
        key: 'terms',
        title: termsMeta.title,
        version: termsMeta.version,
        updatedAt: termsMeta.updatedAt,
        href: legalRoutes.terms.format(),
    },
    {
        key: 'privacy',
        title: privacyPolicyMeta.title,
        version: privacyPolicyMeta.version,
        updatedAt: privacyPolicyMeta.updatedAt,
        href: legalRoutes.privacy.format(),
    },
];

/**
 * The documents to ask about, in a fixed order and without unknown keys.
 *
 * A key the backend knows and this build does not means the bundle is older
 * than the backend. Dropping it is the safe half of that: the screen asks about
 * what it can actually show, and the gate keeps sending the person here until
 * the newer bundle arrives, rather than rendering an empty card that accepts
 * something nobody read.
 */
export const describePendingDocuments = (
    pending: readonly string[],
): PendingLegalDocument[] =>
    DOCUMENTS.filter((document) => pending.includes(document.key));
