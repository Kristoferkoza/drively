'use server';

import { revalidatePaths } from '@/lib/actions';

import {
    resolveDriverZoneReportsService,
    resolveDriverZoneSubmissionService,
} from '../api';
import type {
    DriverZoneModerationAction,
    DriverZoneSubmissionModerationAction,
} from '../schemas';
import { getStringValue } from './formData';
import { getSubmissionModerationInput } from './parsers';
import {
    getReportModerationRevalidationPaths,
    getSubmissionModerationRevalidationPaths,
} from './revalidationPaths';

export const resolveDriverZoneReports = async (
    postUuid: string,
    action: DriverZoneModerationAction,
    formData: FormData,
): Promise<void> => {
    await resolveDriverZoneReportsService(postUuid, {
        action,
        note: getStringValue(formData, 'note'),
    });

    revalidatePaths(getReportModerationRevalidationPaths());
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

    revalidatePaths(getSubmissionModerationRevalidationPaths());
};
