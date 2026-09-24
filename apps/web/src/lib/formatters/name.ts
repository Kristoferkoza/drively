interface PersonName {
    firstName?: string | null;
    lastName?: string | null;
}

/** A person's display name; with neither part given, the fallback (an e-mail, say) or an empty string. */
export const formatFullName = (
    { firstName, lastName }: PersonName,
    fallback?: string | null,
): string =>
    [firstName, lastName]
        .map((part) => part?.trim())
        .filter(Boolean)
        .join(' ') ||
    fallback ||
    '';
