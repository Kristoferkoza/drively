import { z } from 'zod';

/**
 * L26-SUPPLY-01: contract for the school interest lead form.
 *
 * The same schema validates the server submission and describes the field
 * options, so the list of cities or ranges cannot drift between the select
 * and the validation. The backend validates everything again: this is a
 * user convenience, not a gate.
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
 * Interests as separate boolean fields rather than an array: the spec
 * describes them as multi-checkbox, and `useHookFormActionState` merges only
 * scalar values into `FormData`, so an array would silently not arrive.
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

// This is how many digits a Polish domestic number has. Loosely checked: a
// school with an unusual number is still a school, and a form that rejects it
// fails at its one job.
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

/** Source from the inbound link; unknown falls back to organic. */
export const normalizeLeadSource = (value: unknown): string => {
    const candidate = String(value ?? '').toUpperCase();
    return LEAD_SOURCES.includes(candidate) ? candidate : 'ORGANIC';
};

/** Checked checkboxes to the list of values expected by the API. */
export const collectLeadInterests = (
    values: Pick<
        SchoolLeadFormValues,
        (typeof LEAD_INTEREST_FIELDS)[number]['name']
    >,
): string[] =>
    LEAD_INTEREST_FIELDS.filter((field) => values[field.name]).map(
        (field) => field.value,
    );
