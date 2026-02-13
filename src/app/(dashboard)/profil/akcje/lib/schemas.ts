import { z } from 'zod';

import { DELETE_ACCOUNT_CONFIRM_PHRASE } from './constants';

export const deleteAccountSchema = z.object({
    confirmation: z
        .string()
        .transform((v) => v.trim())
        .refine((v) => v === DELETE_ACCOUNT_CONFIRM_PHRASE, {
            message: `Wpisz '${DELETE_ACCOUNT_CONFIRM_PHRASE}' aby potwierdzić`,
        }),
});

export type DeleteAccountPayload = z.infer<typeof deleteAccountSchema>;
