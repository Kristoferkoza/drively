/**
 * Normalizes a website URL to a safe, clickable href.
 *
 * - Trims whitespace.
 * - Returns `null` for empty/undefined/null input.
 * - If the input does not start with `http://` or `https://`, it prefixes it with `https://`.
 *
 * @param website - A website URL (can be `null`/`undefined`/empty).
 * @returns A normalized absolute URL string or `null` if the input is empty.
 *
 * @example
 * normalizeWebsiteHref("example.com"); // "https://example.com"
 * @example
 * normalizeWebsiteHref(" https://example.com "); // "https://example.com"
 * @example
 * normalizeWebsiteHref(""); // null
 */
export const normalizeWebsiteHref = (
    website?: string | null,
): string | null => {
    const value = website?.trim();
    if (!value) return null;

    if (value.startsWith('http://') || value.startsWith('https://')) {
        return value;
    }

    return `https://${value}`;
};
