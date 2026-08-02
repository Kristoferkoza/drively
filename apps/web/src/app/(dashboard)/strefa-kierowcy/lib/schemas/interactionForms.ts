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

// L26-DZ-07: what a moderator may rewrite in a draft before publishing it.
// Mirrors editorial_revisions.py, minus the fields nobody edits from a queue.
export const draftRevisionFormSchema = z
    .object({
        title: z
            .string()
            .trim()
            .max(180, 'Tytuł może mieć maksymalnie 180 znaków.')
            .default(''),
        excerpt: z
            .string()
            .trim()
            .max(280, 'Zapowiedź może mieć maksymalnie 280 znaków.')
            .default(''),
        content: z.string().trim().default(''),
        summaryForLearners: z
            .string()
            .trim()
            .max(500, 'Podsumowanie może mieć maksymalnie 500 znaków.')
            .default(''),
        note: z
            .string()
            .trim()
            .max(500, 'Notatka może mieć maksymalnie 500 znaków.')
            .default(''),
    })
    .superRefine((data, ctx) => {
        // The backend refuses a correction with no fields, and so does this:
        // a moderator who pressed save by accident gets told here rather than
        // after a round trip.
        if (
            !data.title &&
            !data.excerpt &&
            !data.content &&
            !data.summaryForLearners
        ) {
            ctx.addIssue({
                code: 'custom',
                path: ['title'],
                message:
                    'Zmień przynajmniej jedno pole, żeby zapisać poprawkę.',
            });
        }
    });

export type MaterialRatingFormData = z.infer<typeof materialRatingFormSchema>;
export type DraftRevisionFormData = z.infer<typeof draftRevisionFormSchema>;
export type DraftRevisionFormField =
    'title' | 'excerpt' | 'content' | 'summaryForLearners' | 'note';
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

export interface DraftRevisionFormState extends FormState {
    fieldErrors?: Partial<Record<DraftRevisionFormField, string>>;
}

export interface ReportModerationFormState extends FormState {
    fieldErrors?: Partial<Record<ReportModerationFormField, string>>;
}
