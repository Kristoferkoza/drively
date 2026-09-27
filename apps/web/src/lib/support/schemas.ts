import { z } from 'zod';

import { createRawSchema, dateTimeSchema } from '@/lib/schemas/transforms';

// The two of `SupportSurface` in apps/common/models.py that this app sends.
// The third, MOBILE, belongs to the mobile client.
export type SupportSurface = 'WEB_APP' | 'WEB_PUBLIC';

const createSupportReportSchema = z.object({
    subject: z
        .string()
        .trim()
        .min(1, 'Podaj temat zgłoszenia.')
        .max(160, 'Temat może mieć najwyżej 160 znaków.'),
    message: z
        .string()
        .trim()
        .min(1, 'Opisz problem.')
        .max(4000, 'Opis może mieć najwyżej 4000 znaków.'),
    // Optional for a signed-in reader, who has an account to answer through;
    // a changed address still has to be one.
    contactEmail: z
        .string()
        .trim()
        .max(254)
        .pipe(
            z.union([
                z.literal(''),
                z.email({ error: 'Podaj poprawny adres e-mail.' }),
            ]),
        )
        .optional()
        .default(''),
});

/** A guest has no account to answer through, so the field is required, as the backend does. */
const createGuestSupportReportSchema = createSupportReportSchema.extend({
    contactEmail: z
        .string()
        .trim()
        .min(1, 'Podaj adres e-mail, żebyśmy mogli odpowiedzieć.')
        .pipe(z.email({ error: 'Podaj poprawny adres e-mail.' })),
});

export type SupportReportFormInput = z.output<typeof createSupportReportSchema>;

// The session decides, not the screen: a public page can have a signed-in
// reader, and the sign-in page a guest.
export const getSupportReportSchema = (signedIn: boolean) =>
    signedIn ? createSupportReportSchema : createGuestSupportReportSchema;

const supportReportSchema = z.object({
    uuid: z.uuid(),
    createdAt: dateTimeSchema,
});

export const rawSupportReportSchema = createRawSchema(supportReportSchema);
export type SupportReport = z.output<typeof supportReportSchema>;
