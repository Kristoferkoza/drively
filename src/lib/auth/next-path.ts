const MAX_NEXT_PATH_LENGTH = 512;

/**
 * Guard anty-open-redirect dla parametru `next` logowania.
 * Akceptuje wylacznie sciezki wzgledne w obrebie aplikacji:
 * - musi zaczynac sie od pojedynczego "/" ("//host" to protocol-relative URL),
 * - zakaz backslashy (przegladarki normalizuja "\" do "/", co otwiera obejscie),
 * - limit dlugosci jako higiena.
 */
export const sanitizeNextPath = (value: unknown): string | null => {
    if (typeof value !== 'string') return null;
    if (!value || value.length > MAX_NEXT_PATH_LENGTH) return null;
    if (!value.startsWith('/')) return null;
    if (value.startsWith('//')) return null;
    if (value.includes('\\')) return null;
    return value;
};
