import { z } from 'zod';

import { isIsoDateString, toUtcDate } from '@/lib/time/iso-date';

// The upper bound is only a safeguard against a typo in the year. There is
// deliberately no lower bound: the platform must support the youngest users
// (cycling card, category AM from 14), so any past date is accepted.
export const MAX_BIRTH_AGE_YEARS = 120;

const BIRTH_DATE_VALIDATION_MESSAGES = {
    invalidFormat: 'Podaj datę urodzenia w formacie DD.MM.RRRR',
    invalidCalendarDate: 'Podana data urodzenia nie istnieje w kalendarzu',
    futureDate: 'Data urodzenia nie może być z przyszłości',
    tooOld: `Podaj datę urodzenia nie starszą niż ${MAX_BIRTH_AGE_YEARS} lat`,
} as const;

// Polish, because the message goes straight into the user's form.
export const getBirthDateValidationError = (iso: string): string | null => {
    if (!isIsoDateString(iso)) {
        return BIRTH_DATE_VALIDATION_MESSAGES.invalidFormat;
    }

    if (!toUtcDate(iso)) {
        return BIRTH_DATE_VALIDATION_MESSAGES.invalidCalendarDate;
    }

    // Local midnight, because the bounds below come from the local `today`.
    const parsed = new Date(`${iso}T00:00:00`);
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
