'use server';

import { createMutationAction, responseSucceeded } from '@/lib/actions';
import { parseApiErrorMessage, parseApiErrorResponse } from '@/lib/api-errors';
import { schoolRoutes } from '@/lib/routes/schools';
import { api } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';
import type { FormState } from '@/types/form-state';
import { formatCountPl } from '@/utils/pluralize-pl';

import {
    parseCreateBookableSlotsInput,
    parseGenerateBookableSlotsPreviewInput,
    parseGeneratedBookableSlotsCommitInput,
    parseHideBookableSlotInput,
    parseRescheduleBookableSlotInput,
    type CreateBookableSlotsInput,
    type GenerateBookableSlotsPreviewInput,
    type GeneratedBookableSlotCommitInput,
    type HideBookableSlotInput,
    type RescheduleBookableSlotInput,
} from './bookable-slot-form-input';
import {
    rawBookableSlotGenerationPreviewSchema,
    rawGeneratedBookableSlotCommitResponseSchema,
    type BookableSlotGenerationPreview,
    type GeneratedBookableSlotCommitResponse,
} from './bookable-slot-generation';
import { getBookableSlotGenerationCommitErrorDescription } from './bookable-slot-generation-errors';

export interface BookableSlotGenerationPreviewState extends FormState {
    preview?: BookableSlotGenerationPreview;
}

export interface BookableSlotGenerationCommitState extends FormState {
    result?: GeneratedBookableSlotCommitResponse;
}

const CREATE_SLOT_ERROR_MESSAGE = 'Nie udało się dodać slotów rezerwacyjnych.';
const HIDE_SLOT_ERROR_MESSAGE = 'Nie udało się ukryć slotu rezerwacyjnego.';
const RESCHEDULE_SLOT_ERROR_MESSAGE =
    'Nie udało się zmienić terminu slotu rezerwacyjnego.';
const GENERATE_PREVIEW_ERROR_MESSAGE =
    'Nie udało się wygenerować podglądu slotów.';
const GENERATE_COMMIT_ERROR_MESSAGE =
    'Nie udało się zapisać wygenerowanych slotów.';

const getCalendarPaths = (schoolSlug: string) => [
    schoolRoutes.lessonCalendar.format({ schoolSlug }),
];

export const createBookableSlotsAction = createMutationAction<
    CreateBookableSlotsInput,
    Response
>({
    parse: parseCreateBookableSlotsInput,
    mutate: ({ schoolSlug, ...payload }) =>
        api.post(
            schoolsApiPaths.membershipCalendarBookableSlots.format({
                schoolSlug,
            }),
            payload,
        ),
    isSuccess: responseSucceeded,
    failure: async ({ result }) => ({
        success: false,
        message: await parseApiErrorMessage(result, CREATE_SLOT_ERROR_MESSAGE),
    }),
    revalidate: ({ input }) => getCalendarPaths(input.schoolSlug),
    success: async ({ result }) => {
        const payload = (await result.json().catch(() => null)) as {
            createdCount?: number;
        } | null;
        const count = payload?.createdCount ?? 0;

        return {
            success: true,
            message: `Dodano ${formatCountPl(count, {
                one: 'slot rezerwacyjny',
                few: 'sloty rezerwacyjne',
                many: 'slotów rezerwacyjnych',
            })}.`,
        };
    },
    errorMessage: CREATE_SLOT_ERROR_MESSAGE,
    logLabel: 'createBookableSlotsAction',
});

export const hideBookableSlotAction = createMutationAction<
    HideBookableSlotInput,
    Response
>({
    parse: parseHideBookableSlotInput,
    mutate: ({ schoolSlug, slotUuid }) =>
        api.del(
            schoolsApiPaths.membershipCalendarBookableSlot.format({
                schoolSlug,
                slotUuid,
            }),
        ),
    isSuccess: responseSucceeded,
    failure: async ({ result }) => ({
        success: false,
        message: await parseApiErrorMessage(result, HIDE_SLOT_ERROR_MESSAGE),
    }),
    revalidate: ({ input }) => getCalendarPaths(input.schoolSlug),
    success: () => ({
        success: true,
        message: 'Slot rezerwacyjny został ukryty przed kursantami.',
    }),
    errorMessage: HIDE_SLOT_ERROR_MESSAGE,
    logLabel: 'hideBookableSlotAction',
});

export const rescheduleBookableSlotAction = createMutationAction<
    RescheduleBookableSlotInput,
    Response
>({
    parse: parseRescheduleBookableSlotInput,
    mutate: ({ schoolSlug, slotUuid, startTime, endTime }) =>
        api.patch(
            schoolsApiPaths.membershipCalendarBookableSlot.format({
                schoolSlug,
                slotUuid,
            }),
            { startTime, endTime },
        ),
    isSuccess: responseSucceeded,
    failure: async ({ result }) => ({
        success: false,
        message: await parseApiErrorMessage(
            result,
            RESCHEDULE_SLOT_ERROR_MESSAGE,
        ),
    }),
    revalidate: ({ input }) => getCalendarPaths(input.schoolSlug),
    success: () => ({
        success: true,
        message: 'Zmieniono termin slotu rezerwacyjnego.',
    }),
    errorMessage: RESCHEDULE_SLOT_ERROR_MESSAGE,
    logLabel: 'rescheduleBookableSlotAction',
});

export const generateBookableSlotsPreviewAction = createMutationAction<
    GenerateBookableSlotsPreviewInput,
    Response,
    BookableSlotGenerationPreviewState
>({
    parse: parseGenerateBookableSlotsPreviewInput,
    mutate: ({ schoolSlug, ...payload }) =>
        api.post(
            schoolsApiPaths.membershipCalendarBookableSlotsGeneratePreview.format(
                {
                    schoolSlug,
                },
            ),
            payload,
        ),
    isSuccess: responseSucceeded,
    failure: async ({ result }) => ({
        success: false,
        message: await parseApiErrorMessage(
            result,
            GENERATE_PREVIEW_ERROR_MESSAGE,
        ),
    }),
    success: async ({ result }) => {
        const raw: unknown = await result.json();
        const preview = rawBookableSlotGenerationPreviewSchema.parse(raw);
        const slotCount = preview.days.reduce(
            (count, day) => count + day.slots.length,
            0,
        );

        return {
            success: true,
            preview,
            message:
                slotCount === 1
                    ? 'Wygenerowano 1 proponowany slot.'
                    : `Wygenerowano ${slotCount} proponowanych slotów.`,
        };
    },
    errorMessage: GENERATE_PREVIEW_ERROR_MESSAGE,
    logLabel: 'generateBookableSlotsPreviewAction',
});

export const commitGeneratedBookableSlotsAction = createMutationAction<
    GeneratedBookableSlotCommitInput,
    Response,
    BookableSlotGenerationCommitState
>({
    parse: parseGeneratedBookableSlotsCommitInput,
    mutate: ({ schoolSlug, ...payload }) =>
        api.post(
            schoolsApiPaths.membershipCalendarBookableSlotsGenerateCommit.format(
                {
                    schoolSlug,
                },
            ),
            payload,
        ),
    isSuccess: responseSucceeded,
    failure: async ({ result }) => {
        const error = await parseApiErrorResponse(
            result,
            GENERATE_COMMIT_ERROR_MESSAGE,
        );

        return {
            success: false,
            message: error.message,
            description: getBookableSlotGenerationCommitErrorDescription(
                error.message,
            ),
        };
    },
    revalidate: ({ input }) => getCalendarPaths(input.schoolSlug),
    success: async ({ result }) => {
        const raw: unknown = await result.json();
        const parsed = rawGeneratedBookableSlotCommitResponseSchema.parse(raw);
        const createdLabel = `Dodano ${formatCountPl(parsed.createdCount, {
            one: 'slot',
            few: 'sloty',
            many: 'slotów',
        })}`;
        const deletedLabel = parsed.deletedCount
            ? ` Usunięto ${formatCountPl(parsed.deletedCount, {
                  one: 'wolny slot',
                  few: 'wolne sloty',
                  many: 'wolnych slotów',
              })}.`
            : '';

        return {
            success: true,
            result: parsed,
            message: `${createdLabel}.${deletedLabel}`,
        };
    },
    errorMessage: GENERATE_COMMIT_ERROR_MESSAGE,
    logLabel: 'commitGeneratedBookableSlotsAction',
});
