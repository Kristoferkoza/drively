import { z } from 'zod';

// The rules mirror the web profile form (`apps/web/src/lib/birth-date.ts` and
// `profil/dane/lib/schemas.ts`) so the same input is accepted on both clients
// and the backend never has to arbitrate between two front-end opinions.
//
// The upper age bound only guards against a mistyped year; there is
// deliberately no lower bound, because category AM starts at 14.
export const MAX_BIRTH_AGE_YEARS = 120;

const PHONE_PATTERN = /^\+?[0-9][0-9\s-]{6,31}$/;

/**
 * Mobile enters the birth date as text.
 *
 * A native date picker would be nicer, but every option is a new dependency and
 * installing one needs a human. Until then the field takes `DD.MM.RRRR` on a
 * numeric keyboard - the format Polish users write by hand - and converts to
 * ISO for the API.
 */
const BIRTH_DATE_PATTERN = /^(\d{2})\.(\d{2})\.(\d{4})$/;

export const toIsoBirthDate = (value: string): string | null => {
    const match = BIRTH_DATE_PATTERN.exec(value.trim());
    if (!match) return null;

    const [, day, month, year] = match;
    return `${year}-${month}-${day}`;
};

export const fromIsoBirthDate = (iso: string | null | undefined): string => {
    if (!iso) return '';
    const [year, month, day] = iso.split('-');
    return year && month && day ? `${day}.${month}.${year}` : '';
};

const isRealCalendarDate = (iso: string): boolean => {
    const [year, month, day] = iso.split('-').map(Number);
    const parsed = new Date(`${iso}T00:00:00`);
    if (Number.isNaN(parsed.getTime())) return false;

    // Reject dates the Date constructor rolled over (31.02 becomes 03.03).
    return (
        parsed.getFullYear() === year &&
        parsed.getMonth() + 1 === month &&
        parsed.getDate() === day
    );
};

export const personalDataSchema = z.object({
    firstName: z
        .string()
        .trim()
        .min(1, 'Imię jest wymagane')
        .max(120, 'Imię jest zbyt długie'),
    lastName: z
        .string()
        .trim()
        .min(1, 'Nazwisko jest wymagane')
        .max(120, 'Nazwisko jest zbyt długie'),
    phone: z
        .string()
        .trim()
        .min(7, 'Numer telefonu jest zbyt krótki')
        .max(32, 'Numer telefonu jest zbyt długi')
        .regex(PHONE_PATTERN, 'Nieprawidłowy numer telefonu'),
    // Optional on mobile: an account created through social login may not carry
    // a birth date yet, and forcing one to save a phone number would be a wall
    // in front of an unrelated edit.
    birthDate: z
        .string()
        .trim()
        .superRefine((value, ctx) => {
            if (value.length === 0) return;

            const iso = toIsoBirthDate(value);
            if (!iso) {
                ctx.addIssue({
                    code: 'custom',
                    message: 'Podaj datę urodzenia w formacie DD.MM.RRRR',
                });
                return;
            }
            if (!isRealCalendarDate(iso)) {
                ctx.addIssue({
                    code: 'custom',
                    message: 'Podana data urodzenia nie istnieje w kalendarzu',
                });
                return;
            }

            const parsed = new Date(`${iso}T00:00:00`);
            const today = new Date();
            if (parsed > today) {
                ctx.addIssue({
                    code: 'custom',
                    message: 'Data urodzenia nie może być z przyszłości',
                });
                return;
            }

            const oldest = new Date(
                today.getFullYear() - MAX_BIRTH_AGE_YEARS,
                today.getMonth(),
                today.getDate(),
            );
            if (parsed < oldest) {
                ctx.addIssue({
                    code: 'custom',
                    message: `Podaj datę urodzenia nie starszą niż ${MAX_BIRTH_AGE_YEARS} lat`,
                });
            }
        }),
});

export type PersonalDataValues = z.infer<typeof personalDataSchema>;
