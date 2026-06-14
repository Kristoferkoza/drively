import 'server-only';

import { api, queryRequired } from '@/server';
import { driverZoneApiPaths } from '@/server/api-paths/driver-zone';

import {
    driverZoneModerationQueueResponseSchema,
    driverZoneModerationResolveResponseSchema,
    driverZoneModerationStatsSchema,
    driverZoneModerationSubmissionQueueResponseSchema,
    driverZoneMySubmissionQueueResponseSchema,
    driverZoneSubmissionModerationResponseSchema,
    type DriverZoneModerationAction,
    type DriverZoneModerationQueueResponse,
    type DriverZoneModerationResolveResponse,
    type DriverZoneModerationStats,
    type DriverZoneModerationSubmissionQueueResponse,
    type DriverZoneMySubmissionQueueResponse,
    type DriverZoneSubmissionModerationAction,
    type DriverZoneSubmissionModerationResponse,
} from '../schemas';
import { ensureDriverZoneMutationResponse } from './errors';
import {
    buildDriverZonePaginationParams,
    type DriverZonePaginationParams,
} from './params';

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

    await ensureDriverZoneMutationResponse(
        response,
        'Nie udało się zaktualizować zgłoszenia moderacyjnego.',
    );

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

    await ensureDriverZoneMutationResponse(
        response,
        'Nie udało się zaktualizować zgłoszeń treści.',
    );

    return driverZoneModerationResolveResponseSchema.parse(
        await response.json(),
    );
};
