const MAX_NEXT_PATH_LENGTH = 512;

// Deliberate: we reject the full range of C0 control characters.
const CONTROL_CHARS_PATTERN = /[\x00-\x1f]/;

// Anti-open-redirect guard: one leading slash only (`//host` is protocol
// relative), no backslashes (browsers normalize them), no C0 controls (the WHATWG
// parser strips tab, CR and LF, turning `/<tab>/evil.example` absolute).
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
