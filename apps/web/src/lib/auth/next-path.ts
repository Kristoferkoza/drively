const MAX_NEXT_PATH_LENGTH = 512;

// Celowo: odrzucamy pelny zakres znakow sterujacych C0.
const CONTROL_CHARS_PATTERN = /[\x00-\x1f]/;

/**
 * Guard anty-open-redirect dla parametru `next` logowania.
 * Akceptuje wylacznie sciezki wzgledne w obrebie aplikacji:
 * - musi zaczynac sie od pojedynczego "/" ("//host" to protocol-relative URL),
 * - zakaz backslashy (przegladarki normalizuja "\" do "/", co otwiera obejscie),
 * - zakaz znakow sterujacych C0 (parser URL wg WHATWG usuwa tab/CR/LF, wiec
 *   "/\t/evil.example" po normalizacji staje sie "//evil.example"),
 * - limit dlugosci jako higiena.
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
