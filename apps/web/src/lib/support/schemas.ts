import { z } from 'zod';

import { createRawSchema, dateTimeSchema } from '@/lib/schemas/transforms';

// The two of `SupportSurface` in apps/common/models.py that this app sends.
// The third, MOBILE, belongs to the mobile client.
export type SupportSurface = 'WEB_APP' | 'WEB_PUBLIC';

export const createSupportReportSchema = z.object({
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
    contactEmail: z.string().trim().max(254).optional().default(''),
});

/**
 * WEB_APP only ever renders inside the authenticated dashboard, where the
 * account is the contact channel; WEB_PUBLIC cannot assume the visitor is
 * signed in, so it both shows and requires the field, matching the backend's
 * own rule in apps/common/support.py.
 */
export const createPublicSupportReportSchema = createSupportReportSchema.extend(
    {
        contactEmail: z
            .string()
            .trim()
            .min(1, 'Podaj adres e-mail, żebyśmy mogli odpowiedzieć.')
            .pipe(z.email({ error: 'Podaj poprawny adres e-mail.' })),
    },
);

export type SupportReportFormInput = z.output<typeof createSupportReportSchema>;

const supportReportSchema = z.object({
    uuid: z.uuid(),
    createdAt: dateTimeSchema,
});

export const rawSupportReportSchema = createRawSchema(supportReportSchema);
export type SupportReport = z.output<typeof supportReportSchema>;
