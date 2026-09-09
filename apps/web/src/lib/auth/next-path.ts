const MAX_NEXT_PATH_LENGTH = 512;

// Deliberate: we reject the full range of C0 control characters.
const CONTROL_CHARS_PATTERN = /[\x00-\x1f]/;

// Anti-open-redirect guard for the login `next` parameter. Only a relative path
// inside the app: a single leading "/" ("//host" is protocol-relative), no
// backslashes (browsers normalize them to "/"), no C0 control characters (the
// WHATWG parser strips tab, CR and LF, which turns "/<tab>/evil.example" into
// an absolute URL), and a length limit as hygiene.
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
