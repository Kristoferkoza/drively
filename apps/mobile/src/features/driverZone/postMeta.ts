import { formatDate } from '@/lib/date';

import type { DriverZonePost } from './api';

/**
 * The line under a title in a reading list (L26-MOB-E01).
 *
 * It differs by kind on purpose. Choosing between two materials is a question of
 * how long they take; choosing what to read among legal updates is a question of
 * what applies from when. One shared "autor · data" line would answer neither.
 */
export function describePostMeta(post: DriverZonePost): string {
    if (post.kind === 'LEGAL_UPDATE') {
        return join([
            post.effectiveFrom
                ? `Obowiązuje od ${formatDate(post.effectiveFrom)}`
                : '',
            post.authorName,
        ]);
    }

    return join([
        post.materialTypeLabel,
        post.estimatedLearningMinutes
            ? `${post.estimatedLearningMinutes} min`
            : '',
        post.licenseCategory ? `kat. ${post.licenseCategory}` : '',
    ]);
}

const join = (parts: string[]) => parts.filter(Boolean).join(' · ');

/**
 * Whether the body on screen is the article or only its teaser.
 *
 * `requiresPayment` alone does not mean locked: the backend computes it from
 * the price and the Drively intermediation flag, and answers `hasAccess: true`
 * for a reader who bought it or holds premium. Reading only the first flag would
 * put a "materiał płatny" notice under content the reader already paid for.
 */
export function isLockedMaterial(post: {
    requiresPayment: boolean;
    hasAccess: boolean;
}): boolean {
    return post.requiresPayment && !post.hasAccess;
}
