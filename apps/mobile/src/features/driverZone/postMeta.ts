import { formatDate } from '@/lib/date';

import type { DriverZonePost, DriverZonePostKind } from './api';

// The only place that decides which fact belongs to which kind. Choosing
// between two materials is a question of how long they take; choosing among
// legal updates is a question of what applies from when. The list renders those
// facts as a column value, as a sentence on the lead card, and as what a screen
// reader announces, all from the two functions below.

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

// A legal update keeps its impact level here. On a list where every entry is a
// change to the law, that level is the only thing separating the one worth
// reading today from routine housekeeping. It comes before the author, because
// nobody scans this list by who filed the change.
export function supportingLine(post: DriverZonePost): string {
    if (post.kind === 'LEGAL_UPDATE') {
        return join([post.legalImpactLevelLabel, post.authorName]);
    }

    return join([
        post.materialTypeLabel,
        post.licenseCategory ? `kat. ${post.licenseCategory}` : '',
    ]);
}

// A value in a column leans on the header above it; this line does not, which
// is why the lead card shows it and a screen reader hears it. Only the legal
// update carries its label into the sentence: '120 min' already says which
// quantity it is, a bare date does not.
export function describePostMeta(post: DriverZonePost): string {
    const value = scanValue(post);
    const named =
        value && post.kind === 'LEGAL_UPDATE'
            ? `${postColumnLabel(post.kind)} ${value}`
            : value;

    return join([named, supportingLine(post)]);
}

// `saved` is passed in rather than recomputed, and it is the same boolean that
// decides whether the mark is drawn. Announcing a state the screen does not
// show is how the mark once disappeared with TalkBack still reading it out.
export function spokenLabel(post: DriverZonePost, saved: boolean): string {
    return join([post.title, describePostMeta(post), saved ? 'Zapisane' : '']);
}

const join = (parts: string[]) => parts.filter(Boolean).join(' · ');

// The backend scopes `posts/<uuid>/saved-material/` to educational materials
// and answers 404 for a legal update, verified against the running backend. So
// this is not a taste question about which article deserves a button: offering
// it would offer an action that cannot succeed.
export function isSavable(post: { kind: DriverZonePost['kind'] }): boolean {
    return post.kind === 'EDUCATIONAL_MATERIAL';
}
