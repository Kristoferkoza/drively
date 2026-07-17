const MAX_NEXT_PATH_LENGTH = 512;

// Deliberate: we reject the full range of C0 control characters.
const CONTROL_CHARS_PATTERN = /[\x00-\x1f]/;

/**
 * Anti-open-redirect guard for the login `next` parameter.
 * Accepts only relative paths within the application:
 * - must start with a single "/" ("//host" is a protocol-relative URL),
 * - no backslashes (browsers normalize "\" to "/", which opens a bypass),
 * - no C0 control characters (the WHATWG URL parser strips tab/CR/LF, so
 *   "/\t/evil.example" becomes "//evil.example" after normalization),
 * - length limit as hygiene.
 */
export const sanitizeNextPath = (value: unknown): string | null => {
    if (typeof value !== 'string') return null;
    if (!value || value.length > MAX_NEXT_PATH_LENGTH) return null;
    if (!value.startsWith('/')) return null;
    if (value.startsWith('//')) return null;
    if (value.includes('\\')) return null;
    if (CONTROL_CHARS_PATTERN.test(value)) return null;
    return value;
};

export const createNextPathHref = (
    pathname: string,
    nextPath: string | null | undefined,
): string => {
    const sanitizedNextPath = sanitizeNextPath(nextPath);
    if (!sanitizedNextPath) return pathname;

    const searchParams = new URLSearchParams({ next: sanitizedNextPath });
    return `${pathname}?${searchParams.toString()}`;
};
