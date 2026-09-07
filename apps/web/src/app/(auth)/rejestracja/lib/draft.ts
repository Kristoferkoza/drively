import { z } from 'zod';

import { BRAND_SLUG } from '@/lib/brand';

import type { RegisterFormValues } from './schemas';

export const REGISTER_DRAFT_KEY = `${BRAND_SLUG}:rejestracja`;

/**
 * What survives leaving the registration wizard.
 *
 * Two kinds of field are deliberately absent. **Passwords** never go to
 * storage: a draft is a convenience, and a password outliving the tab is a
 * liability. **Consents** are not restored either, because ticking a box has to
 * be a deliberate act by the person who is bound by it; re-checking it from
 * storage would answer a legal question on their behalf.
 */
const draftSchema = z.object({
    values: z.object({
        firstName: z.string(),
        lastName: z.string(),
        birthDate: z.string(),
        phone: z.string(),
        email: z.string(),
    }),
});

export type RegisterDraft = z.infer<typeof draftSchema>;

export const toDraft = (values: RegisterFormValues): RegisterDraft => ({
    values: {
        firstName: values.firstName,
        lastName: values.lastName,
        birthDate: values.birthDate,
        phone: values.phone,
        email: values.email,
    },
});

/** A draft holding nothing is not worth restoring, or writing. */
export const isDraftEmpty = (draft: RegisterDraft): boolean =>
    Object.values(draft.values).every((value) => value.trim() === '');

/** Storage is untrusted input: anything that does not parse is discarded. */
export const readDraft = (raw: string | null): RegisterDraft | null => {
    if (!raw) return null;

    try {
        const parsed = draftSchema.safeParse(JSON.parse(raw));
        if (!parsed.success) return null;

        return isDraftEmpty(parsed.data) ? null : parsed.data;
    } catch {
        return null;
    }
};
