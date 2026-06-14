import 'server-only';

import { api } from '@/server';
import { driverZoneApiPaths } from '@/server/api-paths/driver-zone';

import {
    driverZonePostSchema,
    type DriverZonePost,
    type EducationalMaterialSubmissionFormData,
    type JobOfferSubmissionFormData,
} from '../schemas';
import { ensureDriverZoneMutationResponse } from './errors';

const toEducationalMaterialSubmissionPayload = (
    input: EducationalMaterialSubmissionFormData,
) => ({
    title: input.title,
    excerpt: input.excerpt,
    content: input.content,
    authorName: input.authorName,
    organizationName: input.organizationName,
    externalUrl: input.externalUrl,
    city: input.city,
    licenseCategory: input.licenseCategory,
    materialType: input.materialType,
    learningCategory: input.learningCategory,
    courseStage: input.courseStage,
    priceType: input.priceType,
    materialDifficultyLevel: input.materialDifficultyLevel,
    estimatedLearningMinutes: input.estimatedLearningMinutes,
    learningGoal: input.learningGoal,
    practiceTasks: input.practiceTasks,
    recommendedAfterProblem: input.recommendedAfterProblem,
    priceAmount: input.priceAmount,
    priceCurrency: input.priceCurrency,
    purchaseUrl: input.purchaseUrl,
    isDrivelyIntermediated: input.isDrivelyIntermediated,
    commercialLabel: input.commercialLabel,
    authorRole: input.authorRole,
    authorCity: input.authorCity,
    authorSchoolName: input.authorSchoolName,
    authorUrl: input.authorUrl,
    authorBio: input.authorBio,
    tags: input.tags,
});

export const submitEducationalMaterialService = async (
    input: EducationalMaterialSubmissionFormData,
): Promise<DriverZonePost> => {
    const response = await api.post(
        driverZoneApiPaths.educationalMaterialSubmissions.format(),
        toEducationalMaterialSubmissionPayload(input),
    );

    await ensureDriverZoneMutationResponse(
        response,
        'Nie udało się wysłać zgłoszenia materiału.',
    );

    return driverZonePostSchema.parse(await response.json());
};

const toJobOfferSubmissionPayload = (input: JobOfferSubmissionFormData) => ({
    title: input.title,
    excerpt: input.excerpt,
    content: input.content,
    organizationName: input.organizationName,
    employerDescription: input.employerDescription,
    employerWebsiteUrl: input.employerWebsiteUrl,
    externalUrl: input.externalUrl,
    contactEmail: input.contactEmail,
    contactPhone: input.contactPhone,
    city: input.city,
    licenseCategory: input.licenseCategory,
    jobOfferType: input.jobOfferType,
    jobContractType: input.jobContractType,
    jobRequirements: input.jobRequirements,
    jobResponsibilities: input.jobResponsibilities,
    jobWorkMode: input.jobWorkMode,
    jobWorkSystem: input.jobWorkSystem,
    jobSalary: input.jobSalary,
    jobSalaryMin: input.jobSalaryMin,
    jobSalaryMax: input.jobSalaryMax,
    jobBenefits: input.jobBenefits,
    jobApplicationDeadline: input.jobApplicationDeadline || null,
    isRemoteRecruitment: input.isRemoteRecruitment,
    jobExperienceLevel: input.jobExperienceLevel,
    tags: input.tags,
});

export const submitJobOfferService = async (
    input: JobOfferSubmissionFormData,
): Promise<DriverZonePost> => {
    const response = await api.post(
        driverZoneApiPaths.jobOfferSubmissions.format(),
        toJobOfferSubmissionPayload(input),
    );

    await ensureDriverZoneMutationResponse(
        response,
        'Nie udało się wysłać zgłoszenia oferty pracy.',
    );

    return driverZonePostSchema.parse(await response.json());
};

export const renewJobOfferService = async (postUuid: string): Promise<void> => {
    const response = await api.post(
        driverZoneApiPaths.renewJobOffer.format({ postUuid }),
    );

    await ensureDriverZoneMutationResponse(
        response,
        'Nie udało się odnowić oferty pracy.',
    );
};
