import 'server-only';

import { query, queryRequired } from '@/server';
import { driverZoneApiPaths } from '@/server/api-paths/driver-zone';

import {
    driverZoneCareerGoalsResponseSchema,
    driverZoneExamMistakesResponseSchema,
    driverZoneGlossaryTermsResponseSchema,
    driverZoneJobAlertsResponseSchema,
    driverZoneLegalUpdateSubscriptionsResponseSchema,
    driverZonePostFilterOptionsSchema,
    driverZonePostKindsResponseSchema,
    driverZonePostSchema,
    driverZonePostsResponseSchema,
    driverZoneRecommendationsResponseSchema,
    driverZoneRemindersResponseSchema,
    driverZoneSubmissionLimitsResponseSchema,
    driverZoneUserPreferencesSchema,
    type DriverZoneCareerGoal,
    type DriverZoneExamMistake,
    type DriverZoneGlossaryTerm,
    type DriverZoneJobAlert,
    type DriverZoneLegalUpdateSubscription,
    type DriverZonePost,
    type DriverZonePostFilterOptions,
    type DriverZonePostKind,
    type DriverZonePostKindOption,
    type DriverZonePostsResponse,
    type DriverZoneRecommendationsResponse,
    type DriverZoneReminder,
    type DriverZoneSubmissionLimitStatus,
    type DriverZoneUserPreferences,
} from '../schemas';
import {
    buildDriverZonePaginationParams,
    buildDriverZonePostsParams,
    type DriverZonePaginationParams,
    type DriverZonePostsParams,
} from './params';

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

export const getDriverZonePost = async (
    postUuid: string,
): Promise<DriverZonePost | null> => {
    return query(
        driverZoneApiPaths.postDetail.format({ postUuid }),
        driverZonePostSchema,
        { nullableStatuses: [401, 403, 404] },
    );
};

export const getDriverZoneCareerGoals = async (): Promise<
    DriverZoneCareerGoal[]
> => {
    return queryRequired(
        driverZoneApiPaths.careerGoals.format(),
        driverZoneCareerGoalsResponseSchema,
        { select: (response) => response.items },
    );
};

export const getDriverZoneExamMistakes = async (): Promise<
    DriverZoneExamMistake[]
> => {
    return queryRequired(
        driverZoneApiPaths.examMistakes.format(),
        driverZoneExamMistakesResponseSchema,
        { select: (response) => response.items },
    );
};

export const getDriverZoneGlossaryTerms = async (): Promise<
    DriverZoneGlossaryTerm[]
> => {
    return queryRequired(
        driverZoneApiPaths.glossary.format(),
        driverZoneGlossaryTermsResponseSchema,
        { select: (response) => response.items },
    );
};

export const getDriverZoneLegalUpdateSubscriptions = async (): Promise<
    DriverZoneLegalUpdateSubscription[]
> => {
    return queryRequired(
        driverZoneApiPaths.legalUpdateSubscriptions.format(),
        driverZoneLegalUpdateSubscriptionsResponseSchema,
        { select: (response) => response.items },
    );
};

export const getDriverZoneReminders = async (): Promise<
    DriverZoneReminder[]
> => {
    return queryRequired(
        driverZoneApiPaths.reminders.format(),
        driverZoneRemindersResponseSchema,
        { select: (response) => response.items },
    );
};

export const getDriverZoneJobAlerts = async (): Promise<
    DriverZoneJobAlert[]
> => {
    return queryRequired(
        driverZoneApiPaths.jobAlerts.format(),
        driverZoneJobAlertsResponseSchema,
        { select: (response) => response.items },
    );
};

export const getDriverZoneRecommendations =
    async (): Promise<DriverZoneRecommendationsResponse> => {
        return queryRequired(
            driverZoneApiPaths.recommendations.format(),
            driverZoneRecommendationsResponseSchema,
        );
    };

export const getDriverZoneUserPreferences =
    async (): Promise<DriverZoneUserPreferences> => {
        return queryRequired(
            driverZoneApiPaths.preferences.format(),
            driverZoneUserPreferencesSchema,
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

export const getDriverZoneSubmissionLimits = async (): Promise<
    DriverZoneSubmissionLimitStatus[]
> => {
    return queryRequired(
        driverZoneApiPaths.submissionLimits.format(),
        driverZoneSubmissionLimitsResponseSchema,
        { select: (response) => response.items },
    );
};
