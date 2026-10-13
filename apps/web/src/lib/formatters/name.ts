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

/** A person inside a sentence, as "instruktor: Anna Nowak": Polish would decline a bare name, this form never needs to. */
export const formatPersonWithRole = (role: string, name: string): string =>
    `${role}: ${name}`;
