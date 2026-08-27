import 'server-only';

import { api } from '@/server';
import { moderationApiPaths } from '@/server/api-paths/moderation';
import { myCoursesApiPaths } from '@/server/api-paths/my-courses';
import { schoolsApiPaths } from '@/server/api-paths/schools';
import { readMutation } from '@/server/read-mutation';

import {
    rawContentReportSchema,
    type ContentReport,
    type CreateContentReport,
} from './schemas';

export interface ContentReportMutationResult {
    report: ContentReport | null;
    errorMessage?: string;
}

const REPORT_ERROR_MESSAGE = 'Nie udało się wysłać zgłoszenia.';

/** Shared by every report surface (review, chat message): only the target path differs. */
const postContentReport = async (
    path: string,
    input: CreateContentReport,
): Promise<ContentReportMutationResult> => {
    const response = await api.post(path, input);

    return readMutation(response, {
        key: 'report',
        parse: (raw) => rawContentReportSchema.parse(raw),
        fallbackMessage: REPORT_ERROR_MESSAGE,
        failureCode: 'CONTENT_REPORT_FAILED',
    });
};

export const reportSchoolReview = (
    reviewUuid: string,
    input: CreateContentReport,
): Promise<ContentReportMutationResult> =>
    postContentReport(
        moderationApiPaths.reviewReport.format({ reviewUuid }),
        input,
    );

export const reportMyCourseChatMessage = (
    courseUuid: string,
    messageUuid: string,
    input: CreateContentReport,
): Promise<ContentReportMutationResult> =>
    postContentReport(
        myCoursesApiPaths.chatMessageReport.format({ courseUuid, messageUuid }),
        input,
    );

export const reportSchoolChatMessage = (
    schoolSlug: string,
    enrollmentUuid: string,
    messageUuid: string,
    input: CreateContentReport,
): Promise<ContentReportMutationResult> =>
    postContentReport(
        schoolsApiPaths.studentChatMessageReport.format({
            schoolSlug,
            enrollmentUuid,
            messageUuid,
        }),
        input,
    );
