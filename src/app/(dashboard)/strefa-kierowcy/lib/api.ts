import 'server-only';

import { api, query, queryRequired, type QueryParams } from '@/server';
import { driverZoneApiPaths } from '@/server/api-paths/driver-zone';

import {
    contentReportResponseSchema,
    driverZoneModerationQueueResponseSchema,
    driverZoneModerationResolveResponseSchema,
    driverZoneModerationStatsSchema,
    driverZoneModerationSubmissionQueueResponseSchema,
    driverZoneMySubmissionQueueResponseSchema,
    driverZonePostFilterOptionsSchema,
    driverZonePostKindsResponseSchema,
    driverZonePostSchema,
    driverZonePostsResponseSchema,
    driverZoneSubmissionModerationResponseSchema,
    type ContentReportFormData,
    type ContentReportResponse,
    type DriverZoneModerationAction,
    type DriverZoneModerationQueueResponse,
    type DriverZoneModerationResolveResponse,
    type DriverZoneModerationStats,
    type DriverZoneModerationSubmissionQueueResponse,
    type DriverZoneMySubmissionQueueResponse,
    type DriverZonePost,
    type DriverZonePostFilterOptions,
    type DriverZonePostKind,
    type DriverZonePostKindOption,
    type DriverZonePostSort,
    type DriverZonePostsResponse,
    type DriverZoneSubmissionModerationAction,
    type DriverZoneSubmissionModerationResponse,
    type EducationalMaterialSubmissionFormData,
    type JobOfferSubmissionFormData,
    type MaterialRatingFormData,
} from './schemas';

interface DriverZonePaginationParams {
    limit: number;
    offset: number;
}

export interface DriverZonePostsParams extends DriverZonePaginationParams {
    kind?: DriverZonePostKind;
    search?: string;
    licenseCategory?: string;
    contentFreshnessStatus?: string;
    tag?: string;
    city?: string;
    materialType?: string;
    learningCategory?: string;
    courseStage?: string;
    priceType?: string;
    materialDifficultyLevel?: string;
    materialDurationRange?: string;
    featuredOnly?: boolean;
    legalScope?: string;
    legalImpactLevel?: string;
    legalAlertOnly?: boolean;
    employerVerificationStatus?: string;
    jobOfferType?: string;
    jobContractType?: string;
    jobWorkMode?: string;
    jobExperienceLevel?: string;
    jobSalaryRange?: string;
    sort?: DriverZonePostSort | string;
}

const buildDriverZonePaginationParams = ({
    limit,
    offset,
}: DriverZonePaginationParams): QueryParams => ({
    limit,
    offset,
});

const buildDriverZonePostsParams = ({
    kind,
    search,
    licenseCategory,
    contentFreshnessStatus,
    tag,
    city,
    materialType,
    learningCategory,
    courseStage,
    priceType,
    materialDifficultyLevel,
    materialDurationRange,
    featuredOnly,
    legalScope,
    legalImpactLevel,
    legalAlertOnly,
    employerVerificationStatus,
    jobOfferType,
    jobContractType,
    jobWorkMode,
    jobExperienceLevel,
    jobSalaryRange,
    sort,
    limit,
    offset,
}: DriverZonePostsParams): QueryParams => ({
    ...buildDriverZonePaginationParams({ limit, offset }),
    kind,
    search,
    licenseCategory,
    contentFreshnessStatus,
    tag,
    city,
    materialType,
    learningCategory,
    courseStage,
    priceType,
    materialDifficultyLevel,
    materialDurationRange,
    featuredOnly,
    legalScope,
    legalImpactLevel,
    legalAlertOnly,
    employerVerificationStatus,
    jobOfferType,
    jobContractType,
    jobWorkMode,
    jobExperienceLevel,
    jobSalaryRange,
    sort,
});

export const getDriverZonePosts = async (
    params: DriverZonePostsParams,
): Promise<DriverZonePostsResponse> => {
    return queryRequired(
        driverZoneApiPaths.posts.format(),
        driverZonePostsResponseSchema,
        { params: buildDriverZonePostsParams(params) },
    );
};

export const getSavedDriverZoneMaterials = async (
    params: DriverZonePaginationParams,
): Promise<DriverZonePostsResponse> => {
    return queryRequired(
        driverZoneApiPaths.savedMaterials.format(),
        driverZonePostsResponseSchema,
        { params: buildDriverZonePaginationParams(params) },
    );
};

export const getCompletedDriverZoneMaterials = async (
    params: DriverZonePaginationParams,
): Promise<DriverZonePostsResponse> => {
    return queryRequired(
        driverZoneApiPaths.completedMaterials.format(),
        driverZonePostsResponseSchema,
        { params: buildDriverZonePaginationParams(params) },
    );
};

export const getSavedDriverZoneJobOffers = async (
    params: DriverZonePaginationParams,
): Promise<DriverZonePostsResponse> => {
    return queryRequired(
        driverZoneApiPaths.savedJobOffers.format(),
        driverZonePostsResponseSchema,
        { params: buildDriverZonePaginationParams(params) },
    );
};

export const getDriverZoneModerationStats =
    async (): Promise<DriverZoneModerationStats> => {
        return queryRequired(
            driverZoneApiPaths.moderationStats.format(),
            driverZoneModerationStatsSchema,
        );
    };

export const getDriverZoneModerationSubmissions = async (
    params: DriverZonePaginationParams,
): Promise<DriverZoneModerationSubmissionQueueResponse> => {
    return queryRequired(
        driverZoneApiPaths.moderationSubmissions.format(),
        driverZoneModerationSubmissionQueueResponseSchema,
        { params: buildDriverZonePaginationParams(params) },
    );
};

export const getDriverZoneMySubmissions = async (
    params: DriverZonePaginationParams,
): Promise<DriverZoneMySubmissionQueueResponse> => {
    return queryRequired(
        driverZoneApiPaths.mySubmissions.format(),
        driverZoneMySubmissionQueueResponseSchema,
        { params: buildDriverZonePaginationParams(params) },
    );
};

export const resolveDriverZoneSubmissionService = async (
    postUuid: string,
    input: {
        action: DriverZoneSubmissionModerationAction;
        rejectionReason: string;
        note: string;
    },
): Promise<DriverZoneSubmissionModerationResponse> => {
    const response = await api.post(
        driverZoneApiPaths.moderationResolveSubmission.format({ postUuid }),
        input,
    );

    if (!response.ok) throw response;

    return driverZoneSubmissionModerationResponseSchema.parse(
        await response.json(),
    );
};

export const getDriverZoneModerationReports = async (
    params: DriverZonePaginationParams,
): Promise<DriverZoneModerationQueueResponse> => {
    return queryRequired(
        driverZoneApiPaths.moderationReports.format(),
        driverZoneModerationQueueResponseSchema,
        { params: buildDriverZonePaginationParams(params) },
    );
};

export const resolveDriverZoneReportsService = async (
    postUuid: string,
    input: { action: DriverZoneModerationAction; note: string },
): Promise<DriverZoneModerationResolveResponse> => {
    const response = await api.post(
        driverZoneApiPaths.moderationResolveReports.format({ postUuid }),
        input,
    );

    if (!response.ok) throw response;

    return driverZoneModerationResolveResponseSchema.parse(
        await response.json(),
    );
};

export const getDriverZonePost = async (
    postUuid: string,
): Promise<DriverZonePost | null> => {
    return query(
        driverZoneApiPaths.postDetail.format({ postUuid }),
        driverZonePostSchema,
        { nullableStatuses: [401, 403, 404] },
    );
};

export const getDriverZonePostKinds = async (): Promise<
    DriverZonePostKindOption[]
> => {
    return queryRequired(
        driverZoneApiPaths.postKinds.format(),
        driverZonePostKindsResponseSchema,
        { select: (response) => response.items },
    );
};

export const getDriverZonePostFilterOptions = async (
    kind: DriverZonePostKind,
): Promise<DriverZonePostFilterOptions> => {
    return queryRequired(
        driverZoneApiPaths.postFilters.format(),
        driverZonePostFilterOptionsSchema,
        { params: { kind } },
    );
};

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

    if (!response.ok) throw response;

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

    if (!response.ok) throw response;

    return driverZonePostSchema.parse(await response.json());
};

export const saveMaterialService = async (
    postUuid: string,
): Promise<DriverZonePost> => {
    const response = await api.post(
        driverZoneApiPaths.savedMaterial.format({ postUuid }),
    );

    if (!response.ok) throw response;

    return driverZonePostSchema.parse(await response.json());
};

export const removeSavedMaterialService = async (
    postUuid: string,
): Promise<void> => {
    const response = await api.del(
        driverZoneApiPaths.savedMaterial.format({ postUuid }),
    );

    if (!response.ok) throw response;
};

export const completeMaterialService = async (
    postUuid: string,
): Promise<DriverZonePost> => {
    const response = await api.post(
        driverZoneApiPaths.completedMaterial.format({ postUuid }),
    );

    if (!response.ok) throw response;

    return driverZonePostSchema.parse(await response.json());
};

export const removeCompletedMaterialService = async (
    postUuid: string,
): Promise<void> => {
    const response = await api.del(
        driverZoneApiPaths.completedMaterial.format({ postUuid }),
    );

    if (!response.ok) throw response;
};

export const rateMaterialService = async (
    postUuid: string,
    input: MaterialRatingFormData,
): Promise<DriverZonePost> => {
    const response = await api.post(
        driverZoneApiPaths.materialRating.format({ postUuid }),
        input,
    );

    if (!response.ok) throw response;

    return driverZonePostSchema.parse(await response.json());
};

export const removeMaterialRatingService = async (
    postUuid: string,
): Promise<DriverZonePost> => {
    const response = await api.del(
        driverZoneApiPaths.materialRating.format({ postUuid }),
    );

    if (!response.ok) throw response;

    return driverZonePostSchema.parse(await response.json());
};

export const saveJobOfferService = async (
    postUuid: string,
): Promise<DriverZonePost> => {
    const response = await api.post(
        driverZoneApiPaths.savedJobOffer.format({ postUuid }),
    );

    if (!response.ok) throw response;

    return driverZonePostSchema.parse(await response.json());
};

export const removeSavedJobOfferService = async (
    postUuid: string,
): Promise<void> => {
    const response = await api.del(
        driverZoneApiPaths.savedJobOffer.format({ postUuid }),
    );

    if (!response.ok) throw response;
};

export const reportDriverZoneContentService = async (
    postUuid: string,
    input: ContentReportFormData,
): Promise<ContentReportResponse> => {
    const response = await api.post(
        driverZoneApiPaths.contentReport.format({ postUuid }),
        input,
    );

    if (!response.ok) throw response;

    return contentReportResponseSchema.parse(await response.json());
};
