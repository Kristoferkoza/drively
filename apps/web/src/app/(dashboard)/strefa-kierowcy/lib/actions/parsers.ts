import type { ValidationResult } from '@/lib/actions';
import {
    getBooleanValue,
    getStringArrayValue,
    getStringValue,
} from '@/lib/forms/formData';

import {
    contentReportFormSchema,
    draftRevisionFormSchema,
    educationalMaterialSubmissionFormSchema,
    jobAlertFormSchema,
    jobOfferSubmissionFormSchema,
    legalUpdateSubscriptionFormSchema,
    materialRatingFormSchema,
    reminderFormSchema,
    reportModerationFormSchema,
    submissionModerationFormSchema,
    type ContentReportFormData,
    type DraftRevisionFormData,
    type EducationalMaterialSubmissionFormData,
    type JobAlertFormData,
    type JobOfferSubmissionFormData,
    type LegalUpdateSubscriptionFormData,
    type MaterialRatingFormData,
    type ReminderFormData,
    type ReportModerationFormData,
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

export const getJobAlertFormInput = (
    formData: FormData,
): ValidationResult<JobAlertFormData> => {
    const parsed = jobAlertFormSchema.safeParse({
        name: getStringValue(formData, 'name'),
        city: getStringValue(formData, 'city'),
        licenseCategory: getStringValue(formData, 'licenseCategory'),
        jobOfferType: getStringValue(formData, 'jobOfferType'),
        jobContractType: getStringValue(formData, 'jobContractType'),
        jobWorkMode: getStringValue(formData, 'jobWorkMode'),
        jobExperienceLevel: getStringValue(formData, 'jobExperienceLevel'),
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

export const getEducationalMaterialSubmissionInput = (
    formData: FormData,
): ValidationResult<EducationalMaterialSubmissionFormData> => {
    const parsed = educationalMaterialSubmissionFormSchema.safeParse({
        title: getStringValue(formData, 'title'),
        excerpt: getStringValue(formData, 'excerpt'),
        content: getStringValue(formData, 'content'),
        authorName: getStringValue(formData, 'authorName'),
        organizationName: getStringValue(formData, 'organizationName'),
        externalUrl: getStringValue(formData, 'externalUrl'),
        city: getStringValue(formData, 'city'),
        licenseCategory: getStringValue(formData, 'licenseCategory'),
        materialType: getStringValue(formData, 'materialType'),
        learningCategory: getStringValue(formData, 'learningCategory'),
        courseStage: getStringValue(formData, 'courseStage'),
        priceType: getStringValue(formData, 'priceType'),
        materialDifficultyLevel: getStringValue(
            formData,
            'materialDifficultyLevel',
        ),
        estimatedLearningMinutes: getStringValue(
            formData,
            'estimatedLearningMinutes',
        ),
        learningGoal: getStringValue(formData, 'learningGoal'),
        practiceTasks: getStringValue(formData, 'practiceTasks'),
        recommendedAfterProblem: getStringValue(
            formData,
            'recommendedAfterProblem',
        ),
        priceAmount: getStringValue(formData, 'priceAmount'),
        priceCurrency: getStringValue(formData, 'priceCurrency'),
        purchaseUrl: getStringValue(formData, 'purchaseUrl'),
        isDrivelyIntermediated: getBooleanValue(
            formData,
            'isDrivelyIntermediated',
        ),
        commercialLabel: getStringValue(formData, 'commercialLabel'),
        authorRole: getStringValue(formData, 'authorRole'),
        authorCity: getStringValue(formData, 'authorCity'),
        authorSchoolName: getStringValue(formData, 'authorSchoolName'),
        authorUrl: getStringValue(formData, 'authorUrl'),
        authorBio: getStringValue(formData, 'authorBio'),
        tags: getStringArrayValue(formData, 'tags'),
    });

    if (!parsed.success) return { success: false };

    return { success: true, data: parsed.data };
};

export const getJobOfferSubmissionInput = (
    formData: FormData,
): ValidationResult<JobOfferSubmissionFormData> => {
    const parsed = jobOfferSubmissionFormSchema.safeParse({
        title: getStringValue(formData, 'title'),
        excerpt: getStringValue(formData, 'excerpt'),
        content: getStringValue(formData, 'content'),
        organizationName: getStringValue(formData, 'organizationName'),
        employerDescription: getStringValue(formData, 'employerDescription'),
        employerWebsiteUrl: getStringValue(formData, 'employerWebsiteUrl'),
        externalUrl: getStringValue(formData, 'externalUrl'),
        contactEmail: getStringValue(formData, 'contactEmail'),
        contactPhone: getStringValue(formData, 'contactPhone'),
        city: getStringValue(formData, 'city'),
        licenseCategory: getStringValue(formData, 'licenseCategory'),
        jobOfferType: getStringValue(formData, 'jobOfferType'),
        jobContractType: getStringValue(formData, 'jobContractType'),
        jobRequirements: getStringValue(formData, 'jobRequirements'),
        jobResponsibilities: getStringValue(formData, 'jobResponsibilities'),
        jobWorkMode: getStringValue(formData, 'jobWorkMode'),
        jobWorkSystem: getStringValue(formData, 'jobWorkSystem'),
        jobSalary: getStringValue(formData, 'jobSalary'),
        jobSalaryMin: getStringValue(formData, 'jobSalaryMin'),
        jobSalaryMax: getStringValue(formData, 'jobSalaryMax'),
        jobBenefits: getStringValue(formData, 'jobBenefits'),
        jobApplicationDeadline: getStringValue(
            formData,
            'jobApplicationDeadline',
        ),
        isRemoteRecruitment: getBooleanValue(formData, 'isRemoteRecruitment'),
        jobExperienceLevel: getStringValue(formData, 'jobExperienceLevel'),
        tags: getStringArrayValue(formData, 'tags'),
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

export const getReportModerationInput = (
    formData: FormData,
): ValidationResult<ReportModerationFormData> => {
    const parsed = reportModerationFormSchema.safeParse({
        action: getStringValue(formData, 'action'),
        note: getStringValue(formData, 'note'),
    });

    if (!parsed.success) return { success: false };

    return { success: true, data: parsed.data };
};

export const getContentReportInput = (
    formData: FormData,
): ValidationResult<ContentReportFormData> => {
    const parsed = contentReportFormSchema.safeParse({
        reason: getStringValue(formData, 'reason'),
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
