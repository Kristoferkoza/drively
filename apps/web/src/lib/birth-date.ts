import { z } from 'zod';

// The upper bound is only a safeguard against a typo in the year. There is
// deliberately no lower bound: the platform must support the youngest users
// (cycling card, category AM from 14), so any past date is accepted.
export const MAX_BIRTH_AGE_YEARS = 120;

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const BIRTH_DATE_VALIDATION_MESSAGES = {
    invalidFormat: 'Podaj datę urodzenia w formacie DD.MM.RRRR',
    invalidCalendarDate: 'Podana data urodzenia nie istnieje w kalendarzu',
    futureDate: 'Data urodzenia nie może być z przyszłości',
    tooOld: `Podaj datę urodzenia nie starszą niż ${MAX_BIRTH_AGE_YEARS} lat`,
} as const;

// Polish, because the message goes straight into the user's form.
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

// The office's field, where an empty value means it was not given.
export const optionalBirthDateSchema = z
    .string()
    .trim()
    .superRefine((value, ctx) => {
        if (value.length === 0) return;
        const error = getBirthDateValidationError(value);
        if (error) ctx.addIssue({ code: 'custom', message: error });
    });
