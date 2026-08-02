import 'server-only';

import { notFound } from 'next/navigation';

import { api, query, queryRequired } from '@/server';
import { driverZoneApiPaths } from '@/server/api-paths/driver-zone';

import {
    driverZoneModerationQueueResponseSchema,
    driverZoneModerationResolveResponseSchema,
    driverZoneModerationStatsSchema,
    driverZoneModerationSubmissionQueueResponseSchema,
    driverZoneModerationSubmissionSchema,
    driverZoneMySubmissionQueueResponseSchema,
    driverZoneSubmissionModerationResponseSchema,
    type DriverZoneModerationAction,
    type DriverZoneModerationQueueResponse,
    type DriverZoneModerationResolveResponse,
    type DriverZoneModerationStats,
    type DriverZoneModerationSubmission,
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

// Permission gate (defense-in-depth): the backend returns 401/403 for users
// without moderation permissions. Instead of an ugly error (queryRequired throws),
// moderation pages show a clean notFound(), mirroring getSchoolAccessOrNotFound.
export const getDriverZoneModerationStatsOrNotFound =
    async (): Promise<DriverZoneModerationStats> => {
        const stats = await query(
            driverZoneApiPaths.moderationStats.format(),
            driverZoneModerationStatsSchema,
            { nullableStatuses: [401, 403, 404] },
        );

        if (!stats) {
            notFound();
        }

        return stats;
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

export const reviseDriverZoneDraftService = async (
    postUuid: string,
    input: Record<string, string>,
): Promise<DriverZoneModerationSubmission> => {
    const response = await api.patch(
        driverZoneApiPaths.moderationReviseSubmission.format({ postUuid }),
        input,
    );

    await ensureDriverZoneMutationResponse(
        response,
        'Nie udało się zapisać poprawki szkicu.',
    );

    return driverZoneModerationSubmissionSchema.parse(await response.json());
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
