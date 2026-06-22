const getAbsoluteBackendBaseUrl = (value: string): string | null => {
    const trimmedValue = value.trim();

    if (!trimmedValue) return null;

    try {
        const url = new URL(trimmedValue);
        return url.toString();
    } catch {
        return null;
    }
};

export const getSocialLoginUrl = (
    backendPath: string,
    publicApiUrl: string,
): string | null => {
    const backendBaseUrl = getAbsoluteBackendBaseUrl(publicApiUrl);

    if (!backendBaseUrl) return null;

    return new URL(backendPath, backendBaseUrl).toString();
};
