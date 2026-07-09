import { createMutationAction } from '@/lib/actions';

import {
    resolveDriverZoneReportsService,
    resolveDriverZoneSubmissionService,
} from '../api';
import type {
    DriverZoneModerationResolveResponse,
    DriverZoneSubmissionModerationResponse,
    ReportModerationFormData,
    ReportModerationFormField,
    ReportModerationFormState,
    SubmissionModerationFormData,
    SubmissionModerationFormField,
    SubmissionModerationFormState,
} from '../schemas';
import { getDriverZoneErrorFormState } from './errorState';
import {
    getReportModerationInput,
    getSubmissionModerationInput,
} from './parsers';
import {
    getReportModerationRevalidationPaths,
    getSubmissionModerationRevalidationPaths,
} from './revalidationPaths';

const INVALID_MODERATION_DATA_MESSAGE =
    'Nieprawidłowe dane decyzji moderacyjnej.';
const UNEXPECTED_SUBMISSION_MODERATION_ERROR_MESSAGE =
    'Nie udało się zapisać decyzji moderacyjnej.';
const UNEXPECTED_REPORT_MODERATION_ERROR_MESSAGE =
    'Nie udało się zamknąć zgłoszeń treści.';

const SUBMISSION_MODERATION_FIELD_MAP: Partial<
    Record<string, SubmissionModerationFormField>
> = {
    rejectionReason: 'rejectionReason',
    note: 'note',
};

const REPORT_MODERATION_FIELD_MAP: Partial<
    Record<string, ReportModerationFormField>
> = {
    note: 'note',
};

const SUBMISSION_MODERATION_SUCCESS_MESSAGES: Record<
    SubmissionModerationFormData['action'],
    string
> = {
    PUBLISH: 'Wpis został opublikowany.',
    REQUEST_CHANGES: 'Zgłoszenie wróciło do autora z prośbą o poprawki.',
    REJECT: 'Zgłoszenie zostało odrzucone.',
};

const REPORT_MODERATION_SUCCESS_MESSAGES: Record<
    ReportModerationFormData['action'],
    string
> = {
    RESTORE: 'Wpis został przywrócony, a zgłoszenia zamknięte.',
    ARCHIVE: 'Wpis został zarchiwizowany, a zgłoszenia zamknięte.',
};

const getResolveSubmissionMutation = (postUuid: string) =>
    createMutationAction<
        SubmissionModerationFormData,
        DriverZoneSubmissionModerationResponse,
        SubmissionModerationFormState
    >({
        parse: getSubmissionModerationInput,
        mutate: (input) =>
            resolveDriverZoneSubmissionService(postUuid, {
                action: input.action,
                rejectionReason: input.rejectionReason,
                note: input.note,
            }),
        revalidate: () => getSubmissionModerationRevalidationPaths(),
        success: ({ input }) => ({
            success: true,
            message: SUBMISSION_MODERATION_SUCCESS_MESSAGES[input.action],
        }),
        catchError: ({ error }) =>
            getDriverZoneErrorFormState(
                error,
                UNEXPECTED_SUBMISSION_MODERATION_ERROR_MESSAGE,
                SUBMISSION_MODERATION_FIELD_MAP,
            ),
        invalidMessage: INVALID_MODERATION_DATA_MESSAGE,
        errorMessage: UNEXPECTED_SUBMISSION_MODERATION_ERROR_MESSAGE,
        logLabel: 'resolveDriverZoneSubmission',
    });

const getResolveReportsMutation = (postUuid: string) =>
    createMutationAction<
        ReportModerationFormData,
        DriverZoneModerationResolveResponse,
        ReportModerationFormState
    >({
        parse: getReportModerationInput,
        mutate: (input) =>
            resolveDriverZoneReportsService(postUuid, {
                action: input.action,
                note: input.note,
            }),
        revalidate: () => getReportModerationRevalidationPaths(),
        success: ({ input }) => ({
            success: true,
            message: REPORT_MODERATION_SUCCESS_MESSAGES[input.action],
        }),
        catchError: ({ error }) =>
            getDriverZoneErrorFormState(
                error,
                UNEXPECTED_REPORT_MODERATION_ERROR_MESSAGE,
                REPORT_MODERATION_FIELD_MAP,
            ),
        invalidMessage: INVALID_MODERATION_DATA_MESSAGE,
        errorMessage: UNEXPECTED_REPORT_MODERATION_ERROR_MESSAGE,
        logLabel: 'resolveDriverZoneReports',
    });

export const resolveDriverZoneSubmission = async (
    postUuid: string,
    previousState: SubmissionModerationFormState,
    formData: FormData,
): Promise<SubmissionModerationFormState> => {
    return await getResolveSubmissionMutation(postUuid)(
        previousState,
        formData,
    );
};

export const resolveDriverZoneReports = async (
    postUuid: string,
    previousState: ReportModerationFormState,
    formData: FormData,
): Promise<ReportModerationFormState> => {
    return await getResolveReportsMutation(postUuid)(previousState, formData);
};
