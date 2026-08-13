export const getSocialLoginUrl = (
    backendPath: string,
    publicApiUrl: string,
): string | null => {
    const trimmed = publicApiUrl.trim();

    if (!trimmed) return null;

    // `new URL(path, base)` already throws on an invalid or relative base, so a
    // separate base-URL validation step adds nothing.
    try {
        return new URL(backendPath, trimmed).toString();
    } catch {
        return null;
    }
};
