import type { QueryParams } from '@/server';

import type { DriverZonePostKind, DriverZonePostSort } from '../schemas';

export interface DriverZonePaginationParams {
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
    authorVerificationStatus?: string;
    publishedAtRange?: string;
    effectiveFromRange?: string;
    lastVerifiedAtRange?: string;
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

export const buildDriverZonePaginationParams = ({
    limit,
    offset,
}: DriverZonePaginationParams): QueryParams => ({
    limit,
    offset,
});

export const buildDriverZonePostsParams = ({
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
    authorVerificationStatus,
    publishedAtRange,
    effectiveFromRange,
    lastVerifiedAtRange,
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
    authorVerificationStatus,
    publishedAtRange,
    effectiveFromRange,
    lastVerifiedAtRange,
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
