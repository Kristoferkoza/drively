import { plural } from './plural';

/**
 * How many rows a school list asks for, and what to say when there are more.
 *
 * The phone used to send no `limit` at all, so the backend applied its default
 * of ten. With ninety learners seeded, an instructor saw ten cards and nothing
 * said the other eighty existed: `totalCount` came down the wire, was validated,
 * and was never shown (L26-MOB-B02).
 *
 * A hundred is the backend's own ceiling (`get_limit_query_param` caps page size
 * there), so asking for more would be refused and asking for less would hide
 * rows for no reason. It is not infinite scrolling, and that is the honest part:
 * a school past a hundred learners is told the number it is not seeing rather
 * than shown a list that quietly stops.
 */
export const LIST_PAGE_LIMIT = 100;

export function withListLimit(path: string): string {
    return `${path}${path.includes('?') ? '&' : '?'}limit=${LIST_PAGE_LIMIT}`;
}

/**
 * The sentence under a truncated list, or nothing when everything is visible.
 *
 * Returns null rather than an empty string so the caller renders no footer at
 * all: a blank line under a complete list reads as a loading state that never
 * finishes.
 */
export function describeListTruncation(
    shown: number,
    total: number,
    nouns: { one: string; few: string; many: string },
): string | null {
    if (total <= shown) return null;
    const label = plural(total, nouns.one, nouns.few, nouns.many);
    return `Widocznych ${shown} z ${total} ${label}. Pozostałe znajdziesz w panelu szkoły.`;
}
