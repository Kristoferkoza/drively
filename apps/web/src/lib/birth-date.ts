// Shared birth date validation (registration, social onboarding, profile
// editing).
//
// The upper age bound is purely a safeguard against a typo in the birth year
// (e.g. 1850). There is deliberately NO lower age bound - the platform must
// support the youngest users too (cycling card, category AM from age 14), so
// we accept any age as long as the date is not in the future.
export const MAX_BIRTH_AGE_YEARS = 120;

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const BIRTH_DATE_VALIDATION_MESSAGES = {
    invalidFormat: 'Podaj datę urodzenia w formacie DD.MM.RRRR',
    invalidCalendarDate: 'Podana data urodzenia nie istnieje w kalendarzu',
    futureDate: 'Data urodzenia nie może być z przyszłości',
    tooOld: `Podaj datę urodzenia nie starszą niż ${MAX_BIRTH_AGE_YEARS} lat`,
} as const;

// Returns a precise validation message for a birth date in ISO format
// (YYYY-MM-DD). The messages are in Polish because they go straight into
// the user's forms.
export const getBirthDateValidationError = (iso: string): string | null => {
    if (!ISO_DATE_PATTERN.test(iso)) {
        return BIRTH_DATE_VALIDATION_MESSAGES.invalidFormat;
    }

    const [year, month, day] = iso.split('-').map(Number);
    const parsed = new Date(`${iso}T00:00:00`);

    if (Number.isNaN(parsed.getTime())) {
        return BIRTH_DATE_VALIDATION_MESSAGES.invalidCalendarDate;
    }

    // Reject dates rolled over by the Date constructor (e.g. 31.02 -> 03.03).
    if (
        parsed.getFullYear() !== year ||
        parsed.getMonth() + 1 !== month ||
        parsed.getDate() !== day
    ) {
        return BIRTH_DATE_VALIDATION_MESSAGES.invalidCalendarDate;
    }

    const today = new Date();
    const oldest = new Date(
        today.getFullYear() - MAX_BIRTH_AGE_YEARS,
        today.getMonth(),
        today.getDate(),
    );

    if (parsed > today) {
        return BIRTH_DATE_VALIDATION_MESSAGES.futureDate;
    }

    if (parsed < oldest) {
        return BIRTH_DATE_VALIDATION_MESSAGES.tooOld;
    }

    return null;
};

// Validates a birth date in ISO format (YYYY-MM-DD): calendar-valid (rejects
// e.g. 2023-02-31, which Date "rolls over" into March), not in the future and
// not older than MAX_BIRTH_AGE_YEARS. There is no lower age bound.
export const isBirthDateWithinRange = (iso: string): boolean =>
    getBirthDateValidationError(iso) === null;
