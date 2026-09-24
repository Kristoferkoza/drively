import type { ValidationResult } from '@/lib/actions';
import { getBooleanValue, getStringValue } from '@/lib/forms/form-data';
import { toValidationResult } from '@/lib/forms/to-validation-result';

import {
    draftRevisionFormSchema,
    legalUpdateSubscriptionFormSchema,
    reminderFormSchema,
    submissionModerationFormSchema,
    type DraftRevisionFormData,
    type LegalUpdateSubscriptionFormData,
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

    return toValidationResult(parsed);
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

    return toValidationResult(parsed);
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

    return toValidationResult(parsed);
};

export const getSubmissionModerationInput = (
    formData: FormData,
): ValidationResult<SubmissionModerationFormData> => {
    const parsed = submissionModerationFormSchema.safeParse({
        action: getStringValue(formData, 'action'),
        rejectionReason: getStringValue(formData, 'rejectionReason'),
        note: getStringValue(formData, 'note'),
    });

    return toValidationResult(parsed);
};
