import z from 'zod';

import { mediaUploadLimitSchema } from '@/lib/media-upload-limits';

const phoneRegex = /^\+?[0-9][0-9\s-]{6,31}$/;

const MIN_BIRTH_AGE_YEARS = 16;
const MAX_BIRTH_AGE_YEARS = 100;

// Data urodzenia musi dawac sensowny wiek (16-100 lat) i nie moze byc z
// przyszlosci - sam format (regex) tego nie pilnowal.
const isBirthDateWithinRange = (value: string): boolean => {
    const parsed = new Date(`${value}T00:00:00`);
    if (Number.isNaN(parsed.getTime())) return false;

    const today = new Date();
    const oldest = new Date(
        today.getFullYear() - MAX_BIRTH_AGE_YEARS,
        today.getMonth(),
        today.getDate(),
    );
    const youngest = new Date(
        today.getFullYear() - MIN_BIRTH_AGE_YEARS,
        today.getMonth(),
        today.getDate(),
    );

    return parsed >= oldest && parsed <= youngest;
};

const userProfileFieldsSchema = z.object({
    uuid: z.uuid(),

    firstName: z
        .string()
        .trim()
        .min(1, { error: 'Imię jest wymagane' })
        .max(120, { error: 'Imię jest zbyt długie' }),

    lastName: z
        .string()
        .trim()
        .min(1, { error: 'Nazwisko jest wymagane' })
        .max(120, { error: 'Nazwisko jest zbyt długie' }),

    email: z
        .string()
        .trim()
        .max(255, { error: 'E-mail jest zbyt długi' })
        .pipe(z.email({ error: 'Nieprawidłowy adres e-mail' })),

    birthDate: z
        .string()
        .trim()
        .min(1, { error: 'Data urodzenia jest wymagana' })
        .regex(/^\d{4}-\d{2}-\d{2}$/, {
            error: 'Nieprawidłowa data urodzenia',
        })
        .refine(isBirthDateWithinRange, {
            error: 'Podaj prawidłową datę urodzenia (wiek od 16 do 100 lat)',
        }),

    phone: z
        .string()
        .trim()
        .min(7, { error: 'Numer telefonu jest zbyt krótki' })
        .max(32, { error: 'Numer telefonu jest zbyt długi' })
        .regex(phoneRegex, { error: 'Nieprawidłowy numer telefonu' }),

    avatarUrl: z.string().trim(),

    mediaLimits: z.object({
        avatar: mediaUploadLimitSchema,
    }),
});

const userProfileInputSchema = userProfileFieldsSchema.omit({
    avatarUrl: true,
    mediaLimits: true,
});

const appendFullName = <T extends { firstName: string; lastName: string }>(
    profile: T,
) => ({
    ...profile,
    fullName: `${profile.firstName} ${profile.lastName}`.trim(),
});

export const userProfileSchema =
    userProfileFieldsSchema.transform(appendFullName);

export const userProfileSaveSchema = userProfileInputSchema;

export const userProfileFormSchema = userProfileInputSchema
    .extend({
        confirmAccuracy: z.boolean().refine((value) => value, {
            error: 'Musisz potwierdzić prawdziwość danych',
        }),
    })
    .transform(({ confirmAccuracy: _confirmAccuracy, ...profile }) => profile);

export type UserProfileInput = z.output<typeof userProfileSaveSchema>;
export type UserProfileFormInput = z.input<typeof userProfileFormSchema>;
export type UserProfile = z.output<typeof userProfileSchema>;
