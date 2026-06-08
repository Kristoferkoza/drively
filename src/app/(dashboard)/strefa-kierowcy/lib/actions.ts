'use server';

import {
    createMutationAction,
    getApiErrorMessage,
    revalidatePaths,
    type ValidationResult,
} from '@/lib/actions';
import { driverZoneRoutes } from '@/lib/routes';
import type { FormState } from '@/types/formState';

import {
    completeMaterialService,
    rateMaterialService,
    removeCompletedMaterialService,
    removeMaterialRatingService,
    removeSavedJobOfferService,
    removeSavedMaterialService,
    reportDriverZoneContentService,
    resolveDriverZoneReportsService,
    resolveDriverZoneSubmissionService,
    saveJobOfferService,
    saveMaterialService,
    submitEducationalMaterialService,
    submitJobOfferService,
} from './api';
import {
    contentReportFormSchema,
    educationalMaterialSubmissionFormSchema,
    jobOfferSubmissionFormSchema,
    materialRatingFormSchema,
    submissionModerationFormSchema,
    type ContentReportFormData,
    type DriverZoneModerationAction,
    type DriverZonePostKind,
    type DriverZoneSubmissionModerationAction,
    type EducationalMaterialSubmissionFormData,
    type JobOfferSubmissionFormData,
    type MaterialRatingFormData,
    type SubmissionModerationFormData,
} from './schemas';

const INVALID_MATERIAL_DATA_MESSAGE =
    'Nieprawidłowe dane zgłoszenia materiału.';
const UNEXPECTED_MATERIAL_ERROR_MESSAGE =
    'Nie udało się wysłać zgłoszenia materiału.';
const INVALID_JOB_OFFER_DATA_MESSAGE =
    'Nieprawidłowe dane zgłoszenia oferty pracy.';
const UNEXPECTED_JOB_OFFER_ERROR_MESSAGE =
    'Nie udało się wysłać zgłoszenia oferty pracy.';

const INVALID_CONTENT_REPORT_DATA_MESSAGE =
    'Nieprawidłowe dane zgłoszenia treści.';
const UNEXPECTED_CONTENT_REPORT_ERROR_MESSAGE = 'Nie udało się zgłosić treści.';

const getDriverZonePostDetailsPath = (
    kind: DriverZonePostKind,
    postUuid: string,
): string => {
    if (kind === 'EDUCATIONAL_MATERIAL') {
        return driverZoneRoutes.educationalMaterialDetails.format({ postUuid });
    }

    if (kind === 'LEGAL_UPDATE') {
        return driverZoneRoutes.legalUpdateDetails.format({ postUuid });
    }

    return driverZoneRoutes.jobOfferDetails.format({ postUuid });
};

const getDriverZoneKindListPath = (kind: DriverZonePostKind): string => {
    if (kind === 'EDUCATIONAL_MATERIAL') {
        return driverZoneRoutes.educationalMaterials.format();
    }

    if (kind === 'LEGAL_UPDATE') {
        return driverZoneRoutes.legalUpdates.format();
    }

    return driverZoneRoutes.jobOffers.format();
};

const getContentReportRevalidationPaths = (
    kind: DriverZonePostKind,
    postUuid: string,
): string[] => [
    driverZoneRoutes.hub.format(),
    getDriverZoneKindListPath(kind),
    getDriverZonePostDetailsPath(kind, postUuid),
];

const getMaterialProgressRevalidationPaths = (postUuid: string): string[] => [
    driverZoneRoutes.hub.format(),
    driverZoneRoutes.educationalMaterials.format(),
    driverZoneRoutes.savedEducationalMaterials.format(),
    driverZoneRoutes.completedEducationalMaterials.format(),
    driverZoneRoutes.educationalMaterialDetails.format({ postUuid }),
];

const getJobOfferSaveRevalidationPaths = (postUuid: string): string[] => [
    driverZoneRoutes.hub.format(),
    driverZoneRoutes.jobOffers.format(),
    driverZoneRoutes.savedJobOffers.format(),
    driverZoneRoutes.jobOfferDetails.format({ postUuid }),
];

const getStringValue = (formData: FormData, name: string): string => {
    const value = formData.get(name);
    return typeof value === 'string' ? value.trim() : '';
};

const getStringArrayValue = (formData: FormData, name: string): string[] =>
    formData
        .getAll(name)
        .filter((value): value is string => typeof value === 'string')
        .map((value) => value.trim())
        .filter(Boolean);

const getBooleanValue = (formData: FormData, name: string): boolean => {
    const value = formData.get(name);
    return value === 'true' || value === 'on';
};

const getEducationalMaterialSubmissionInput = (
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

const getJobOfferSubmissionInput = (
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

const getSubmissionModerationInput = (
    formData: FormData,
): ValidationResult<SubmissionModerationFormData> => {
    const parsed = submissionModerationFormSchema.safeParse({
        rejectionReason: getStringValue(formData, 'rejectionReason'),
        note: getStringValue(formData, 'note'),
    });

    if (!parsed.success) return { success: false };

    return { success: true, data: parsed.data };
};

const getContentReportInput = (
    formData: FormData,
): ValidationResult<ContentReportFormData> => {
    const parsed = contentReportFormSchema.safeParse({
        reason: getStringValue(formData, 'reason'),
        note: getStringValue(formData, 'note'),
    });

    if (!parsed.success) return { success: false };

    return { success: true, data: parsed.data };
};

const getMaterialRatingInput = (
    formData: FormData,
): ValidationResult<MaterialRatingFormData> => {
    const parsed = materialRatingFormSchema.safeParse({
        value: getStringValue(formData, 'value'),
    });

    if (!parsed.success) return { success: false };

    return { success: true, data: parsed.data };
};

export const submitEducationalMaterial = createMutationAction<
    EducationalMaterialSubmissionFormData,
    Awaited<ReturnType<typeof submitEducationalMaterialService>>,
    FormState
>({
    parse: getEducationalMaterialSubmissionInput,
    mutate: submitEducationalMaterialService,
    revalidate: () => [
        driverZoneRoutes.hub.format(),
        driverZoneRoutes.educationalMaterials.format(),
    ],
    success: () => ({
        success: true,
        message: 'Materiał został wysłany do weryfikacji.',
        description:
            'Po akceptacji przez administrację pojawi się w Strefie kierowcy.',
    }),
    catchError: async ({ error }) => {
        if (error instanceof Response) {
            return {
                success: false,
                message: await getApiErrorMessage(
                    error,
                    UNEXPECTED_MATERIAL_ERROR_MESSAGE,
                ),
            };
        }

        return { success: false, message: UNEXPECTED_MATERIAL_ERROR_MESSAGE };
    },
    invalidMessage: INVALID_MATERIAL_DATA_MESSAGE,
    errorMessage: UNEXPECTED_MATERIAL_ERROR_MESSAGE,
    logLabel: 'submitEducationalMaterial',
});

export const submitJobOffer = createMutationAction<
    JobOfferSubmissionFormData,
    Awaited<ReturnType<typeof submitJobOfferService>>,
    FormState
>({
    parse: getJobOfferSubmissionInput,
    mutate: submitJobOfferService,
    revalidate: () => [
        driverZoneRoutes.hub.format(),
        driverZoneRoutes.jobOffers.format(),
    ],
    success: () => ({
        success: true,
        message: 'Oferta pracy została wysłana do weryfikacji.',
        description:
            'Po akceptacji przez administrację pojawi się w Strefie kierowcy.',
    }),
    catchError: async ({ error }) => {
        if (error instanceof Response) {
            return {
                success: false,
                message: await getApiErrorMessage(
                    error,
                    UNEXPECTED_JOB_OFFER_ERROR_MESSAGE,
                ),
            };
        }

        return { success: false, message: UNEXPECTED_JOB_OFFER_ERROR_MESSAGE };
    },
    invalidMessage: INVALID_JOB_OFFER_DATA_MESSAGE,
    errorMessage: UNEXPECTED_JOB_OFFER_ERROR_MESSAGE,
    logLabel: 'submitJobOffer',
});

export const saveMaterial = async (
    postUuid: string,
    _formData?: FormData,
): Promise<void> => {
    await saveMaterialService(postUuid);
    revalidatePaths(getMaterialProgressRevalidationPaths(postUuid));
};

export const removeSavedMaterial = async (
    postUuid: string,
    _formData?: FormData,
): Promise<void> => {
    await removeSavedMaterialService(postUuid);
    revalidatePaths(getMaterialProgressRevalidationPaths(postUuid));
};

export const completeMaterial = async (
    postUuid: string,
    _formData?: FormData,
): Promise<void> => {
    await completeMaterialService(postUuid);
    revalidatePaths(getMaterialProgressRevalidationPaths(postUuid));
};

export const removeCompletedMaterial = async (
    postUuid: string,
    _formData?: FormData,
): Promise<void> => {
    await removeCompletedMaterialService(postUuid);
    revalidatePaths(getMaterialProgressRevalidationPaths(postUuid));
};

export const rateMaterial = async (
    postUuid: string,
    formData: FormData,
): Promise<void> => {
    const parsed = getMaterialRatingInput(formData);
    if (!parsed.success) return;

    await rateMaterialService(postUuid, parsed.data);
    revalidatePaths(getMaterialProgressRevalidationPaths(postUuid));
};

export const removeMaterialRating = async (
    postUuid: string,
    _formData?: FormData,
): Promise<void> => {
    await removeMaterialRatingService(postUuid);
    revalidatePaths(getMaterialProgressRevalidationPaths(postUuid));
};

export const saveJobOffer = async (
    postUuid: string,
    _formData?: FormData,
): Promise<void> => {
    await saveJobOfferService(postUuid);
    revalidatePaths(getJobOfferSaveRevalidationPaths(postUuid));
};

export const removeSavedJobOffer = async (
    postUuid: string,
    _formData?: FormData,
): Promise<void> => {
    await removeSavedJobOfferService(postUuid);
    revalidatePaths(getJobOfferSaveRevalidationPaths(postUuid));
};

export const reportDriverZoneContent = async (
    postUuid: string,
    kind: DriverZonePostKind,
    _prev: FormState,
    formData: FormData,
): Promise<FormState> => {
    const parsed = getContentReportInput(formData);
    if (!parsed.success) {
        return { success: false, message: INVALID_CONTENT_REPORT_DATA_MESSAGE };
    }

    try {
        const result = await reportDriverZoneContentService(
            postUuid,
            parsed.data,
        );
        revalidatePaths(getContentReportRevalidationPaths(kind, postUuid));

        if (result.wasAutoHidden) {
            return {
                success: true,
                message: 'Dziękujemy za zgłoszenie.',
                description:
                    'Ten wpis trafił do ponownej weryfikacji i został tymczasowo ukryty.',
            };
        }

        return {
            success: true,
            message: 'Dziękujemy za zgłoszenie.',
            description: 'Moderatorzy Drively sprawdzą tę treść.',
        };
    } catch (error) {
        console.error('[reportDriverZoneContent] API error:', error);
        if (error instanceof Response) {
            return {
                success: false,
                message: await getApiErrorMessage(
                    error,
                    UNEXPECTED_CONTENT_REPORT_ERROR_MESSAGE,
                ),
            };
        }

        return {
            success: false,
            message: UNEXPECTED_CONTENT_REPORT_ERROR_MESSAGE,
        };
    }
};

export const resolveDriverZoneReports = async (
    postUuid: string,
    action: DriverZoneModerationAction,
    formData: FormData,
): Promise<void> => {
    await resolveDriverZoneReportsService(postUuid, {
        action,
        note: getStringValue(formData, 'note'),
    });

    revalidatePaths([
        driverZoneRoutes.moderationReports.format(),
        driverZoneRoutes.hub.format(),
        driverZoneRoutes.educationalMaterials.format(),
        driverZoneRoutes.legalUpdates.format(),
        driverZoneRoutes.jobOffers.format(),
    ]);
};

export const resolveDriverZoneSubmission = async (
    postUuid: string,
    action: DriverZoneSubmissionModerationAction,
    formData: FormData,
): Promise<void> => {
    const parsed = getSubmissionModerationInput(formData);
    if (!parsed.success) return;

    await resolveDriverZoneSubmissionService(postUuid, {
        action,
        rejectionReason: parsed.data.rejectionReason,
        note: parsed.data.note,
    });

    revalidatePaths([
        driverZoneRoutes.moderationSubmissions.format(),
        driverZoneRoutes.hub.format(),
        driverZoneRoutes.educationalMaterials.format(),
        driverZoneRoutes.legalUpdates.format(),
        driverZoneRoutes.jobOffers.format(),
    ]);
};
