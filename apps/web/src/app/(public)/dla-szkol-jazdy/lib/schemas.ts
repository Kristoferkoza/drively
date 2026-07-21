import { z } from 'zod';

/**
 * L26-SUPPLY-01 — kontrakt formularza zainteresowania szkoły.
 *
 * Ten sam schemat waliduje wysyłkę na serwerze i opisuje opcje pól, więc lista
 * miast czy przedziałów nie może rozjechać się między selectem a walidacją.
 * Backend waliduje wszystko ponownie — to jest wygoda użytkownika, nie bramka.
 */

export const LEAD_CITY_OPTIONS = [
    { value: 'WARSAW', label: 'Warszawa' },
    { value: 'TORUN', label: 'Toruń' },
    { value: 'OTHER', label: 'Inne miasto' },
];

export const LEAD_INSTRUCTOR_COUNT_OPTIONS = [
    { value: 'SOLO', label: '1 instruktor' },
    { value: 'SMALL', label: '2–5 instruktorów' },
    { value: 'MEDIUM', label: '6–10 instruktorów' },
    { value: 'LARGE', label: '11 i więcej instruktorów' },
];

/**
 * Zainteresowania jako osobne pola boolean, a nie tablica: spec opisuje je jako
 * multi-checkbox, a `useHookFormActionState` scala do `FormData` wyłącznie
 * wartości skalarne — tablica cicho by nie dojechała.
 */
export const LEAD_INTEREST_FIELDS = [
    {
        name: 'interestMoreStudents',
        value: 'MORE_STUDENTS',
        label: 'Więcej kursantów',
    },
    {
        name: 'interestSchoolSystem',
        value: 'SCHOOL_SYSTEM',
        label: 'System do prowadzenia szkoły',
    },
    {
        name: 'interestOnlinePayments',
        value: 'ONLINE_PAYMENTS',
        label: 'Płatności online',
    },
    { name: 'interestOther', value: 'OTHER', label: 'Coś innego' },
] as const;

export const LEAD_SOURCES = ['ORGANIC', 'OUTBOUND', 'REFERRAL', 'PRINT'];

const cityValues = LEAD_CITY_OPTIONS.map((option) => option.value) as [
    string,
    ...string[],
];
const instructorCountValues = LEAD_INSTRUCTOR_COUNT_OPTIONS.map(
    (option) => option.value,
) as [string, ...string[]];

// Tyle cyfr ma polski numer krajowy. Luźno — szkoła pod nietypowym numerem to
// nadal szkoła, a formularz, który ją odrzuca, nie robi swojej jedynej roboty.
const MINIMUM_PHONE_DIGITS = 9;

export const schoolLeadSchema = z
    .object({
        schoolName: z.string().trim().min(2, 'Podaj nazwę szkoły.').max(200),
        city: z.enum(cityValues, { message: 'Wybierz miasto.' }),
        cityOther: z.string().trim().max(100),
        contactName: z
            .string()
            .trim()
            .min(2, 'Podaj imię i nazwisko.')
            .max(150),
        phone: z
            .string()
            .trim()
            .max(32)
            .refine(
                (value) =>
                    (value.match(/\d/g) ?? []).length >= MINIMUM_PHONE_DIGITS,
                'Podaj numer telefonu, na który możemy zadzwonić.',
            ),
        email: z.email('Podaj poprawny adres e-mail.').max(254),
        instructorCount: z.enum(instructorCountValues, {
            message: 'Wybierz liczbę instruktorów.',
        }),
        interestMoreStudents: z.boolean(),
        interestSchoolSystem: z.boolean(),
        interestOnlinePayments: z.boolean(),
        interestOther: z.boolean(),
        contactConsent: z
            .boolean()
            .refine(Boolean, 'Bez zgody na kontakt nie możemy oddzwonić.'),
        marketingConsent: z.boolean(),
    })
    .refine((data) => data.city !== 'OTHER' || Boolean(data.cityOther), {
        path: ['cityOther'],
        message: 'Napisz, w jakim mieście działacie.',
    });

export type SchoolLeadFormValues = z.infer<typeof schoolLeadSchema>;

/** Źródło z linku wejściowego; nieznane degraduje do organicznego. */
export const normalizeLeadSource = (value: unknown): string => {
    const candidate = String(value ?? '').toUpperCase();
    return LEAD_SOURCES.includes(candidate) ? candidate : 'ORGANIC';
};

/** Zaznaczone checkboxy → lista wartości oczekiwana przez API. */
export const collectLeadInterests = (
    values: Pick<
        SchoolLeadFormValues,
        (typeof LEAD_INTEREST_FIELDS)[number]['name']
    >,
): string[] =>
    LEAD_INTEREST_FIELDS.filter((field) => values[field.name]).map(
        (field) => field.value,
    );
