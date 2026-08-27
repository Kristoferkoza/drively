import { z } from 'zod';

import { createRawSchema, dateTimeSchema } from '@/lib/schemas/transforms';

const contentReportReasonSchema = z.enum([
    'OFFENSIVE',
    'SPAM',
    'HARASSMENT',
    'OTHER',
]);

export type ContentReportReason = z.infer<typeof contentReportReasonSchema>;

const CONTENT_REPORT_REASON_VALUES = contentReportReasonSchema.options;

export const CONTENT_REPORT_REASON_OPTIONS: {
    value: ContentReportReason;
    label: string;
}[] = [
    { value: 'OFFENSIVE', label: 'Obraźliwa treść' },
    { value: 'SPAM', label: 'Spam lub reklama' },
    { value: 'HARASSMENT', label: 'Nękanie' },
    { value: 'OTHER', label: 'Inny powód' },
];

export const createContentReportSchema = z.object({
    // A plain string (not the enum) so an unselected default ('') is a valid
    // form value to start from, matching the review-rating field's pattern.
    reason: z
        .string()
        .refine(
            (value) =>
                CONTENT_REPORT_REASON_VALUES.includes(
                    value as ContentReportReason,
                ),
            { error: 'Wybierz powód zgłoszenia.' },
        )
        .transform((value) => value as ContentReportReason),
    note: z
        .string()
        .trim()
        .max(1000, 'Opis może mieć najwyżej 1000 znaków.')
        .default(''),
});

export type CreateContentReport = z.output<typeof createContentReportSchema>;

const contentReportSchema = z.object({
    uuid: z.uuid(),
    reason: contentReportReasonSchema,
    status: z.enum(['NEW', 'RESOLVED']),
    createdAt: dateTimeSchema,
});

export const rawContentReportSchema = createRawSchema(contentReportSchema);
export type ContentReport = z.output<typeof contentReportSchema>;
