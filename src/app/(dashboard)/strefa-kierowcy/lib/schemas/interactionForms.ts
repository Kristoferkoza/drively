import { z } from 'zod';

import {
    driverZoneContentReportReasonSchema,
    driverZoneSubmissionRejectionReasonSchema,
} from './enums';

export const materialRatingFormSchema = z.object({
    value: z.coerce.number().int().min(1).max(5),
});

export const submissionModerationFormSchema = z.object({
    rejectionReason: z
        .union([driverZoneSubmissionRejectionReasonSchema, z.literal('')])
        .default(''),
    note: z
        .string()
        .trim()
        .max(500, 'Notatka może mieć maksymalnie 500 znaków.')
        .default(''),
});

export const contentReportFormSchema = z.object({
    reason: z
        .union([driverZoneContentReportReasonSchema, z.literal('')])
        .refine(Boolean, { message: 'Wybierz powód zgłoszenia.' }),
    note: z
        .string()
        .trim()
        .max(500, 'Opis zgłoszenia może mieć maksymalnie 500 znaków.')
        .default(''),
});

export const contentReportResponseSchema = z.object({
    isReportedByMe: z.boolean(),
    reportCount: z.number().int().min(0),
    wasAutoHidden: z.boolean(),
});

export type MaterialRatingFormData = z.infer<typeof materialRatingFormSchema>;
export type SubmissionModerationFormData = z.infer<
    typeof submissionModerationFormSchema
>;
export type ContentReportFormData = z.infer<typeof contentReportFormSchema>;
export type ContentReportResponse = z.infer<typeof contentReportResponseSchema>;
