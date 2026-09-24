interface NamedPerson {
    firstName?: string | null;
    lastName?: string | null;
}

// Staff and account payloads carry no `fullName`, unlike a learner's, so the
// name is joined here once; an empty result falls back to what the caller shows.
export const fullName = (
    person: NamedPerson | null | undefined,
    fallback = '',
): string =>
    [person?.firstName, person?.lastName].filter(Boolean).join(' ') || fallback;
