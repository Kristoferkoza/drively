import z from 'zod';

import { getBirthDateValidationError } from '@/lib/birth-date';
import { mediaUploadLimitSchema } from '@/lib/media-upload-limits';
import type { FormState } from '@/types/form-state';

const phoneRegex = /^\+?[0-9][0-9\s-]{6,31}$/;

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
        .superRefine((value, ctx) => {
            if (value.length === 0) return;

            const error = getBirthDateValidationError(value);
            if (!error) return;

            ctx.addIssue({
                code: 'custom',
                message: error,
            });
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

// What an account holds rather than what the form demands: a learner enrolled
// by the school has no birth date or phone yet, and this page is where they add them.
export const userProfileSchema = userProfileFieldsSchema
    .extend({
        birthDate: z.string().trim(),
        phone: z.string().trim(),
    })
    .transform(appendFullName);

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

export interface UserProfileSaveState extends FormState {
    profile?: UserProfile;
}
