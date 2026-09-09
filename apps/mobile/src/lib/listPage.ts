import { plural } from './plural';

// The phone used to send no `limit`, so an instructor saw ten of ninety learners
// with nothing saying the rest existed. A hundred is the backend's ceiling. Not
// infinite scrolling: past it the school is told the number it is not seeing.
export const LIST_PAGE_LIMIT = 100;

export function withListLimit(path: string): string {
    return `${path}${path.includes('?') ? '&' : '?'}limit=${LIST_PAGE_LIMIT}`;
}

// Returns null rather than an empty string so the caller renders no footer at
// all: a blank line under a complete list reads as a loading state that never
// finishes.
export function describeListTruncation(
    shown: number,
    total: number,
    nouns: { one: string; few: string; many: string },
): string | null {
    if (total <= shown) return null;
    const label = plural(total, nouns.one, nouns.few, nouns.many);
    return `Widocznych ${shown} z ${total} ${label}. Pozostałe znajdziesz w panelu szkoły.`;
}
