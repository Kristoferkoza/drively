'use server';

import { createMutationAction } from '@/lib/actions';

import {
    resolveDriverZoneSubmissionService,
    reviseDriverZoneDraftService,
} from '../api';
import type {
    DraftRevisionFormData,
    DraftRevisionFormField,
    DraftRevisionFormState,
    DriverZoneModerationSubmission,
    DriverZoneSubmissionModerationResponse,
    SubmissionModerationFormData,
    SubmissionModerationFormField,
    SubmissionModerationFormState,
} from '../schemas';
import { getDriverZoneErrorFormState } from './errorState';
import { getDraftRevisionInput, getSubmissionModerationInput } from './parsers';
import { getSubmissionModerationRevalidationPaths } from './revalidationPaths';

const INVALID_MODERATION_DATA_MESSAGE =
    'Nieprawidłowe dane decyzji moderacyjnej.';
const UNEXPECTED_SUBMISSION_MODERATION_ERROR_MESSAGE =
    'Nie udało się zapisać decyzji moderacyjnej.';

const SUBMISSION_MODERATION_FIELD_MAP: Partial<
    Record<string, SubmissionModerationFormField>
> = {
    rejectionReason: 'rejectionReason',
    note: 'note',
};

const SUBMISSION_MODERATION_SUCCESS_MESSAGES: Record<
    SubmissionModerationFormData['action'],
    string
> = {
    PUBLISH: 'Wpis został opublikowany.',
    REQUEST_CHANGES: 'Szkic wrócił do poprawy.',
    REJECT: 'Szkic został odrzucony.',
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

const DRAFT_REVISION_FIELD_MAP: Partial<
    Record<string, DraftRevisionFormField>
> = {
    title: 'title',
    excerpt: 'excerpt',
    content: 'content',
    summaryForLearners: 'summaryForLearners',
    note: 'note',
};

const UNEXPECTED_DRAFT_REVISION_ERROR_MESSAGE =
    'Nie udało się zapisać poprawki szkicu.';

// Only the fields the moderator actually changed travel to the backend. Sending
// the whole entry back would overwrite text nobody touched with a stale copy of
// itself if two people had the queue open (L26-DZ-07).
const getChangedFields = ({
    title,
    excerpt,
    content,
    summaryForLearners,
}: DraftRevisionFormData) => ({
    ...(title ? { title } : {}),
    ...(excerpt ? { excerpt } : {}),
    ...(content ? { content } : {}),
    ...(summaryForLearners ? { summaryForLearners } : {}),
});

const getReviseDraftMutation = (postUuid: string) =>
    createMutationAction<
        DraftRevisionFormData,
        DriverZoneModerationSubmission,
        DraftRevisionFormState
    >({
        parse: getDraftRevisionInput,
        mutate: (input) =>
            reviseDriverZoneDraftService(postUuid, {
                ...getChangedFields(input),
                ...(input.note ? { note: input.note } : {}),
            }),
        revalidate: () => getSubmissionModerationRevalidationPaths(),
        success: () => ({
            success: true,
            message: 'Poprawka zapisana. Szkic dalej czeka na decyzję.',
        }),
        catchError: ({ error }) =>
            getDriverZoneErrorFormState(
                error,
                UNEXPECTED_DRAFT_REVISION_ERROR_MESSAGE,
                DRAFT_REVISION_FIELD_MAP,
            ),
        invalidMessage: INVALID_MODERATION_DATA_MESSAGE,
        errorMessage: UNEXPECTED_DRAFT_REVISION_ERROR_MESSAGE,
        logLabel: 'reviseDriverZoneDraft',
    });

export const reviseDriverZoneDraft = async (
    postUuid: string,
    previousState: DraftRevisionFormState,
    formData: FormData,
): Promise<DraftRevisionFormState> => {
    return await getReviseDraftMutation(postUuid)(previousState, formData);
};
