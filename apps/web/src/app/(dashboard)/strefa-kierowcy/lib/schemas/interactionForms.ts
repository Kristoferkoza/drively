import { z } from 'zod';

import type { FormState } from '@/types/formState';

import {
    driverZoneContentReportReasonSchema,
    driverZoneModerationActionSchema,
    driverZoneSubmissionModerationActionSchema,
    driverZoneSubmissionRejectionReasonSchema,
} from './enums';

export const materialRatingFormSchema = z.object({
    value: z.coerce.number().int().min(1).max(5),
});

// Mirrors the backend validation rules (submission_moderation.py) so the error
// surfaces on the field before the request is even sent.
export const submissionModerationFormSchema = z
    .object({
        action: driverZoneSubmissionModerationActionSchema,
        rejectionReason: z
            .union([driverZoneSubmissionRejectionReasonSchema, z.literal('')])
            .default(''),
        note: z
            .string()
            .trim()
            .max(500, 'Notatka może mieć maksymalnie 500 znaków.')
            .default(''),
    })
    .superRefine((data, ctx) => {
        if (data.action === 'REJECT' && !data.rejectionReason) {
            ctx.addIssue({
                code: 'custom',
                path: ['rejectionReason'],
                message: 'Wybierz powód odrzucenia zgłoszenia.',
            });
        }

        if (data.action === 'REQUEST_CHANGES' && !data.note) {
            ctx.addIssue({
                code: 'custom',
                path: ['note'],
                message:
                    'Napisz, co autor powinien poprawić przed ponowną publikacją.',
            });
        }
    });

export const reportModerationFormSchema = z.object({
    action: driverZoneModerationActionSchema,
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
export type SubmissionModerationFormField = 'rejectionReason' | 'note';
export type ReportModerationFormData = z.infer<
    typeof reportModerationFormSchema
>;
export type ReportModerationFormField = 'note';
export type ContentReportFormData = z.infer<typeof contentReportFormSchema>;
export type ContentReportResponse = z.infer<typeof contentReportResponseSchema>;

export interface SubmissionModerationFormState extends FormState {
    fieldErrors?: Partial<Record<SubmissionModerationFormField, string>>;
}

export interface ReportModerationFormState extends FormState {
    fieldErrors?: Partial<Record<ReportModerationFormField, string>>;
}
