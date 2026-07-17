import { z } from 'zod';

import { DELETE_ACCOUNT_CONFIRM_PHRASE } from './constants';

export const deleteAccountSchema = z.object({
    confirmation: z
        .string()
        .transform((v) => v.trim())
        .refine((v) => v === DELETE_ACCOUNT_CONFIRM_PHRASE, {
            error: `Wpisz '${DELETE_ACCOUNT_CONFIRM_PHRASE}' aby potwierdzić`,
        }),
    // The backend requires a password for password-based accounts; social-login
    // accounts (no password) may leave this field empty - hence optional on FE.
    currentPassword: z.string().default(''),
});

export type DeleteAccountFormInput = z.input<typeof deleteAccountSchema>;
export type DeleteAccountPayload = z.output<typeof deleteAccountSchema>;
