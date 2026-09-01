import { formatDate } from '@/lib/date';

import type { DriverZonePost, DriverZonePostKind } from './api';

/**
 * The facts a reading list shows about one entry, and the only place that
 * decides which fact belongs to which kind (L26-MOB-E01).
 *
 * They differ by kind on purpose. Choosing between two materials is a question
 * of how long they take; choosing what to read among legal updates is a
 * question of what applies from when. One shared "autor · data" line would
 * answer neither.
 *
 * The list renders those facts three ways over: as a bare value in a column, as
 * a whole sentence on the lead card, and as what a screen reader announces. All
 * three come from the two functions below, so the rule has one home rather than
 * a second copy sitting next to the JSX, waiting to drift away from this one.
 */

/** What the column header calls `scanValue`. */
export function postColumnLabel(kind: DriverZonePostKind): string {
    return kind === 'LEGAL_UPDATE' ? 'Obowiązuje od' : 'Czas';
}

/**
 * The single fact the list puts in a column of its own: from when a legal
 * update applies, how long a material takes. Empty when the entry does not
 * carry it, so the column stays blank instead of printing a dangling unit.
 */
export function scanValue(post: DriverZonePost): string {
    if (post.kind === 'LEGAL_UPDATE') {
        return post.effectiveFrom ? formatDate(post.effectiveFrom) : '';
    }

    return post.estimatedLearningMinutes
        ? `${post.estimatedLearningMinutes} min`
        : '';
}

/**
 * What is left of the kind's facts, read under the title.
 *
 * A legal update keeps its impact level here. On a list where every entry is a
 * change to the law, "Ważna dla kursantów" is the only thing that separates the
 * one worth reading today from routine housekeeping, and dropping it left the
 * reader with a date and a name that rank nothing. It comes before the author,
 * because nobody scans this list by who filed the change.
 */
export function supportingLine(post: DriverZonePost): string {
    if (post.kind === 'LEGAL_UPDATE') {
        return join([post.legalImpactLevelLabel, post.authorName]);
    }

    return join([
        post.materialTypeLabel,
        post.licenseCategory ? `kat. ${post.licenseCategory}` : '',
    ]);
}

/**
 * The same facts as one line that names itself.
 *
 * A value in a column leans on the header above it. This does not, which is why
 * it is what the lead card shows and what a screen reader hears. Only the legal
 * update carries its label into the sentence: '120 min' already says which
 * quantity it is, a bare date does not.
 */
export function describePostMeta(post: DriverZonePost): string {
    const value = scanValue(post);
    const named =
        value && post.kind === 'LEGAL_UPDATE'
            ? `${postColumnLabel(post.kind)} ${value}`
            : value;

    return join([named, supportingLine(post)]);
}

/**
 * What a screen reader announces for one entry.
 *
 * `saved` is passed in rather than recomputed here, and it is the same boolean
 * that decides whether the mark is drawn. Announcing a state the screen does
 * not show is how the mark silently disappeared from the newest entry once,
 * with TalkBack still reading it out.
 */
export function spokenLabel(post: DriverZonePost, saved: boolean): string {
    return join([post.title, describePostMeta(post), saved ? 'Zapisane' : '']);
}

const join = (parts: string[]) => parts.filter(Boolean).join(' · ');

/**
 * Whether this entry can go on the reader's own list.
 *
 * The backend scopes `posts/<uuid>/saved-material/` to educational materials and
 * answers **404** for a legal update, verified against the running backend. So
 * this is not a taste question about which article deserves a button: offering
 * it on an aktualność prawna would offer an action that cannot succeed.
 */
export function isSavable(post: { kind: DriverZonePost['kind'] }): boolean {
    return post.kind === 'EDUCATIONAL_MATERIAL';
}
