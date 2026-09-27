import z from 'zod';

import { getBirthDateValidationError } from '@/lib/birth-date';
import { formatFullName } from '@/lib/formatters/name';
import { mediaUploadLimitSchema } from '@/lib/media-upload-limits';
import { phoneNumberSchema } from '@/lib/phone';
import type { FormState } from '@/types/form-state';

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

    phone: phoneNumberSchema,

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
    fullName: formatFullName(profile),
});

// What an account holds rather than what the form demands: the backend keeps the
// name, birth date and phone blank-able, and this page is where they get filled in.
export const userProfileSchema = userProfileFieldsSchema
    .extend({
        firstName: z.string().trim(),
        lastName: z.string().trim(),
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
