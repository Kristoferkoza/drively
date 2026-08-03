'use server';

import { z } from 'zod';

import { createMutationAction, responseSucceeded } from '@/lib/actions';
import { parseApiErrorMessage, parseApiErrorResponse } from '@/lib/api-errors';
import { schoolRoutes } from '@/lib/routes/schools';
import { timeHHmmSchema } from '@/lib/time/schemas';
import { api } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';
import type { FormState } from '@/types/formState';
import { formatCountPl } from '@/utils/pluralizePl';

import {
    rawBookableSlotGenerationPreviewSchema,
    rawGeneratedBookableSlotCommitResponseSchema,
    validateBookableSlotDrafts,
    type BookableSlotGenerationPreview,
    type GeneratedBookableSlotCommitResponse,
} from './bookable-slot-generation';
import { getBookableSlotGenerationCommitErrorDescription } from './bookable-slot-generation-errors';

interface CreateBookableSlotsInput {
    schoolSlug: string;
    instructorUuid?: string;
    date: string;
    startTime: string;
    endTime: string;
    durationMinutes: number;
    note: string;
}

interface HideBookableSlotInput {
    schoolSlug: string;
    slotUuid: string;
}

interface RescheduleBookableSlotInput {
    schoolSlug: string;
    slotUuid: string;
    startTime: string;
    endTime: string;
}

interface GenerateBookableSlotsPreviewInput {
    schoolSlug: string;
    instructorUuid?: string;
    dateFrom: string;
    dateTo: string;
    preferredDurationMinutes: number;
    replaceExistingFreeSlots: boolean;
}

interface GeneratedBookableSlotCommitInput {
    schoolSlug: string;
    instructorUuid?: string;
    existingSlotUuidsToDelete: string[];
    slots: {
        date: string;
        startTime: string;
        endTime: string;
        durationMinutes: number;
    }[];
    note: string;
}

export interface BookableSlotGenerationPreviewState extends FormState {
    preview?: BookableSlotGenerationPreview;
}

export interface BookableSlotGenerationCommitState extends FormState {
    result?: GeneratedBookableSlotCommitResponse;
}

const BOOKABLE_SLOT_GENERATION_MAX_RANGE_DAYS = 31;
const DAY_IN_MS = 24 * 60 * 60 * 1000;

const getInclusiveIsoDateRangeDays = (dateFrom: string, dateTo: string) => {
    const fromTime = Date.parse(`${dateFrom}T00:00:00.000Z`);
    const toTime = Date.parse(`${dateTo}T00:00:00.000Z`);

    if (Number.isNaN(fromTime) || Number.isNaN(toTime)) return null;

    return Math.floor((toTime - fromTime) / DAY_IN_MS) + 1;
};

const generatedBookableSlotCommitPayloadSchema = z.object({
    existingSlotUuidsToDelete: z.array(z.uuid()).default([]),
    slots: z
        .array(
            z.object({
                date: z.iso.date(),
                startTime: timeHHmmSchema,
                endTime: timeHHmmSchema,
                durationMinutes: z.union([
                    z.literal(60),
                    z.literal(90),
                    z.literal(120),
                ]),
            }),
        )
        .min(1),
});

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

const getRequiredString = (formData: FormData, key: string) => {
    const value = formData.get(key);
    return typeof value === 'string' ? value.trim() : '';
};

const getOptionalString = (formData: FormData, key: string) =>
    getRequiredString(formData, key) || undefined;

const getRequiredTimeString = (formData: FormData, key: string) =>
    getRequiredString(formData, key).replace(/\s/g, '');

const parseBooleanString = (value: string) =>
    value === 'true' || value === 'on';

const parseDurationMinutes = (value: string) => Number(value);

const validateDurationMinutes = (durationMinutes: number, message: string) => {
    if ([60, 90, 120].includes(durationMinutes)) return null;
    return { success: false as const, message };
};

const parseCreateBookableSlotsInput = (
    formData: FormData,
):
    | { success: true; data: CreateBookableSlotsInput }
    | { success: false; message: string } => {
    const schoolSlug = getRequiredString(formData, 'schoolSlug');
    const date = getRequiredString(formData, 'date');
    const startTime = getRequiredTimeString(formData, 'startTime');
    const endTime = getRequiredTimeString(formData, 'endTime');
    const durationMinutes = parseDurationMinutes(
        getRequiredString(formData, 'durationMinutes'),
    );

    if (!schoolSlug || !date || !startTime || !endTime) {
        return {
            success: false,
            message: 'Uzupełnij datę oraz godziny zakresu slotów.',
        };
    }

    const durationError = validateDurationMinutes(
        durationMinutes,
        'Wybierz długość slotu: 60, 90 albo 120 minut.',
    );
    if (durationError) return durationError;

    return {
        success: true,
        data: {
            schoolSlug,
            instructorUuid: getOptionalString(formData, 'instructorUuid'),
            date,
            startTime,
            endTime,
            durationMinutes,
            note: getRequiredString(formData, 'note'),
        },
    };
};

const parseHideBookableSlotInput = (
    formData: FormData,
):
    | { success: true; data: HideBookableSlotInput }
    | { success: false; message: string } => {
    const schoolSlug = getRequiredString(formData, 'schoolSlug');
    const slotUuid = getRequiredString(formData, 'slotUuid');

    if (!schoolSlug || !slotUuid) {
        return {
            success: false,
            message: 'Nie udało się rozpoznać slotu do ukrycia.',
        };
    }

    return { success: true, data: { schoolSlug, slotUuid } };
};

const parseRescheduleBookableSlotInput = (
    formData: FormData,
):
    | { success: true; data: RescheduleBookableSlotInput }
    | { success: false; message: string } => {
    const schoolSlug = getRequiredString(formData, 'schoolSlug');
    const slotUuid = getRequiredString(formData, 'slotUuid');
    const startTime = getRequiredTimeString(formData, 'startTime');
    const endTime = getRequiredTimeString(formData, 'endTime');

    if (!schoolSlug || !slotUuid || !startTime || !endTime) {
        return {
            success: false,
            message: 'Nie udało się rozpoznać nowego terminu slotu.',
        };
    }

    return {
        success: true,
        data: { schoolSlug, slotUuid, startTime, endTime },
    };
};

const parseGenerateBookableSlotsPreviewInput = (
    formData: FormData,
):
    | { success: true; data: GenerateBookableSlotsPreviewInput }
    | { success: false; message: string } => {
    const schoolSlug = getRequiredString(formData, 'schoolSlug');
    const dateFrom = getRequiredString(formData, 'dateFrom');
    const dateTo = getRequiredString(formData, 'dateTo');
    const durationMinutes = parseDurationMinutes(
        getRequiredString(formData, 'preferredDurationMinutes'),
    );

    if (!schoolSlug || !dateFrom || !dateTo) {
        return {
            success: false,
            message:
                'Wybierz zakres dat, dla którego chcesz wygenerować sloty.',
        };
    }

    if (dateTo < dateFrom) {
        return {
            success: false,
            message: 'Data końcowa nie może być wcześniejsza niż początkowa.',
        };
    }

    const rangeDays = getInclusiveIsoDateRangeDays(dateFrom, dateTo);
    if (
        rangeDays === null ||
        rangeDays > BOOKABLE_SLOT_GENERATION_MAX_RANGE_DAYS
    ) {
        return {
            success: false,
            message: 'Wybierz zakres generowania nie dłuższy niż 31 dni.',
        };
    }

    const durationError = validateDurationMinutes(
        durationMinutes,
        'Wybierz preferowaną długość slotu: 60, 90 albo 120 minut.',
    );
    if (durationError) return durationError;

    return {
        success: true,
        data: {
            schoolSlug,
            instructorUuid: getOptionalString(formData, 'instructorUuid'),
            dateFrom,
            dateTo,
            preferredDurationMinutes: durationMinutes,
            replaceExistingFreeSlots: parseBooleanString(
                getRequiredString(formData, 'replaceExistingFreeSlots'),
            ),
        },
    };
};

const parseGeneratedBookableSlotsCommitInput = (
    formData: FormData,
):
    | { success: true; data: GeneratedBookableSlotCommitInput }
    | { success: false; message: string } => {
    const schoolSlug = getRequiredString(formData, 'schoolSlug');
    const payloadJson = getRequiredString(formData, 'payload');

    if (!schoolSlug || !payloadJson) {
        return {
            success: false,
            message: 'Brakuje danych wygenerowanych slotów do zapisania.',
        };
    }

    let rawPayload: unknown;
    try {
        rawPayload = JSON.parse(payloadJson) as unknown;
    } catch {
        return {
            success: false,
            message: 'Nie udało się odczytać wygenerowanych slotów.',
        };
    }

    const parsedPayload =
        generatedBookableSlotCommitPayloadSchema.safeParse(rawPayload);

    if (!parsedPayload.success) {
        return {
            success: false,
            message: 'Sprawdź wygenerowane sloty przed zapisem.',
        };
    }

    const draftValidation = validateBookableSlotDrafts(
        parsedPayload.data.slots.map((slot, index) => ({
            id: `${slot.date}-${slot.startTime}-${slot.endTime}-${index}`,
            date: slot.date,
            startTime: slot.startTime,
            endTime: slot.endTime,
            durationMinutes: String(slot.durationMinutes),
        })),
    );

    if (!draftValidation.isValid) {
        const [firstIssue] = draftValidation.issues;
        return {
            success: false,
            message:
                firstIssue?.message ??
                'Popraw wygenerowane sloty przed zapisem.',
        };
    }

    return {
        success: true,
        data: {
            schoolSlug,
            instructorUuid: getOptionalString(formData, 'instructorUuid'),
            existingSlotUuidsToDelete:
                parsedPayload.data.existingSlotUuidsToDelete,
            slots: parsedPayload.data.slots,
            note: getRequiredString(formData, 'note'),
        },
    };
};

const createBookableSlotsMutation = createMutationAction<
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

const hideBookableSlotMutation = createMutationAction<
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

const rescheduleBookableSlotMutation = createMutationAction<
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

const generateBookableSlotsPreviewMutation = createMutationAction<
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
        const raw = await result.json();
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

const commitGeneratedBookableSlotsMutation = createMutationAction<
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
        const raw = await result.json();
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

export const createBookableSlotsAction = async (
    previousState: FormState,
    formData: FormData,
): Promise<FormState> => createBookableSlotsMutation(previousState, formData);

export const hideBookableSlotAction = async (
    previousState: FormState,
    formData: FormData,
): Promise<FormState> => hideBookableSlotMutation(previousState, formData);

export const rescheduleBookableSlotAction = async (
    previousState: FormState,
    formData: FormData,
): Promise<FormState> =>
    rescheduleBookableSlotMutation(previousState, formData);

export const generateBookableSlotsPreviewAction = async (
    previousState: BookableSlotGenerationPreviewState,
    formData: FormData,
): Promise<BookableSlotGenerationPreviewState> =>
    generateBookableSlotsPreviewMutation(previousState, formData);

export const commitGeneratedBookableSlotsAction = async (
    previousState: BookableSlotGenerationCommitState,
    formData: FormData,
): Promise<BookableSlotGenerationCommitState> =>
    commitGeneratedBookableSlotsMutation(previousState, formData);
