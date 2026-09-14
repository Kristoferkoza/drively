import { z } from 'zod';

import type { FormState } from '@/types/form-state';

import {
    driverZoneSubmissionModerationActionSchema,
    driverZoneSubmissionRejectionReasonSchema,
} from './enums';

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

export type DraftRevisionFormData = z.infer<typeof draftRevisionFormSchema>;
export type DraftRevisionFormField =
    'title' | 'excerpt' | 'content' | 'summaryForLearners' | 'note';
export type SubmissionModerationFormData = z.infer<
    typeof submissionModerationFormSchema
>;
export type SubmissionModerationFormField = 'rejectionReason' | 'note';

export interface SubmissionModerationFormState extends FormState {
    fieldErrors?: Partial<Record<SubmissionModerationFormField, string>>;
}

export interface DraftRevisionFormState extends FormState {
    fieldErrors?: Partial<Record<DraftRevisionFormField, string>>;
}
