import { z } from 'zod';

import { DELETE_ACCOUNT_CONFIRM_PHRASE } from './constants';

export const deleteAccountSchema = z.object({
    confirmation: z
        .string()
        .transform((v) => v.trim())
        .refine((v) => v === DELETE_ACCOUNT_CONFIRM_PHRASE, {
            error: `Wpisz '${DELETE_ACCOUNT_CONFIRM_PHRASE}' aby potwierdzić`,
        }),
    // Backend wymaga hasla dla kont haslowych; konta z logowania spolecznego
    // (bez hasla) moga zostawic to pole puste - dlatego opcjonalne po stronie FE.
    currentPassword: z.string().default(''),
});

export type DeleteAccountFormInput = z.input<typeof deleteAccountSchema>;
export type DeleteAccountPayload = z.output<typeof deleteAccountSchema>;
