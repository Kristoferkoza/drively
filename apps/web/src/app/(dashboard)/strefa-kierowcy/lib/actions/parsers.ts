import type { ValidationResult } from '@/lib/actions';
import { getBooleanValue, getStringValue } from '@/lib/forms/formData';

import {
    draftRevisionFormSchema,
    legalUpdateSubscriptionFormSchema,
    materialRatingFormSchema,
    reminderFormSchema,
    submissionModerationFormSchema,
    type DraftRevisionFormData,
    type LegalUpdateSubscriptionFormData,
    type MaterialRatingFormData,
    type ReminderFormData,
    type SubmissionModerationFormData,
} from '../schemas';

export const getReminderFormInput = (
    formData: FormData,
): ValidationResult<ReminderFormData> => {
    const parsed = reminderFormSchema.safeParse({
        title: getStringValue(formData, 'title'),
        reminderType: getStringValue(formData, 'reminderType'),
        dueDate: getStringValue(formData, 'dueDate'),
        notifyDaysBefore: getStringValue(formData, 'notifyDaysBefore'),
        repeatIntervalMonths: getStringValue(formData, 'repeatIntervalMonths'),
        note: getStringValue(formData, 'note'),
    });

    if (!parsed.success) return { success: false };

    return { success: true, data: parsed.data };
};

export const getLegalUpdateSubscriptionFormInput = (
    formData: FormData,
): ValidationResult<LegalUpdateSubscriptionFormData> => {
    const parsed = legalUpdateSubscriptionFormSchema.safeParse({
        name: getStringValue(formData, 'name'),
        city: getStringValue(formData, 'city'),
        licenseCategory: getStringValue(formData, 'licenseCategory'),
        legalScope: getStringValue(formData, 'legalScope'),
        legalImpactLevel: getStringValue(formData, 'legalImpactLevel'),
        importantOnly: getBooleanValue(formData, 'importantOnly'),
    });

    if (!parsed.success) return { success: false };

    return { success: true, data: parsed.data };
};

export const getDraftRevisionInput = (
    formData: FormData,
): ValidationResult<DraftRevisionFormData> => {
    const parsed = draftRevisionFormSchema.safeParse({
        title: getStringValue(formData, 'title'),
        excerpt: getStringValue(formData, 'excerpt'),
        content: getStringValue(formData, 'content'),
        summaryForLearners: getStringValue(formData, 'summaryForLearners'),
        note: getStringValue(formData, 'note'),
    });

    if (!parsed.success) return { success: false };

    return { success: true, data: parsed.data };
};

export const getSubmissionModerationInput = (
    formData: FormData,
): ValidationResult<SubmissionModerationFormData> => {
    const parsed = submissionModerationFormSchema.safeParse({
        action: getStringValue(formData, 'action'),
        rejectionReason: getStringValue(formData, 'rejectionReason'),
        note: getStringValue(formData, 'note'),
    });

    if (!parsed.success) return { success: false };

    return { success: true, data: parsed.data };
};

export const getMaterialRatingInput = (
    formData: FormData,
): ValidationResult<MaterialRatingFormData> => {
    const parsed = materialRatingFormSchema.safeParse({
        value: getStringValue(formData, 'value'),
    });

    if (!parsed.success) return { success: false };

    return { success: true, data: parsed.data };
};
