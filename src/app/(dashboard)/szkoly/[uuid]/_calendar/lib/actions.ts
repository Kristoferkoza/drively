'use server';

import { createMutationAction, responseSucceeded } from '@/lib/actions';
import { parseApiErrorMessage } from '@/lib/api-errors';
import { schoolRoutes } from '@/lib/routes/schools';
import { api } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';
import type { FormState } from '@/types/formState';

interface CreateBookableSlotsInput {
    schoolUuid: string;
    instructorUuid?: string;
    date: string;
    startTime: string;
    endTime: string;
    durationMinutes: number;
    note: string;
}

interface HideBookableSlotInput {
    schoolUuid: string;
    slotUuid: string;
}

const CREATE_SLOT_ERROR_MESSAGE = 'Nie udało się dodać slotów rezerwacyjnych.';
const HIDE_SLOT_ERROR_MESSAGE = 'Nie udało się ukryć slotu rezerwacyjnego.';

const getCalendarPaths = (schoolUuid: string) => [
    schoolRoutes.lessonCalendar.format({ schoolUuid }),
];

const getRequiredString = (formData: FormData, key: string) => {
    const value = formData.get(key);
    return typeof value === 'string' ? value.trim() : '';
};

const getRequiredTimeString = (formData: FormData, key: string) =>
    getRequiredString(formData, key).replace(/\s/g, '');

const parseCreateBookableSlotsInput = (
    formData: FormData,
):
    | { success: true; data: CreateBookableSlotsInput }
    | { success: false; message: string } => {
    const schoolUuid = getRequiredString(formData, 'schoolUuid');
    const date = getRequiredString(formData, 'date');
    const startTime = getRequiredTimeString(formData, 'startTime');
    const endTime = getRequiredTimeString(formData, 'endTime');
    const durationValue = getRequiredString(formData, 'durationMinutes');
    const durationMinutes = Number(durationValue);

    if (!schoolUuid || !date || !startTime || !endTime) {
        return {
            success: false,
            message: 'Uzupełnij datę oraz godziny zakresu slotów.',
        };
    }

    if (![60, 90, 120].includes(durationMinutes)) {
        return {
            success: false,
            message: 'Wybierz długość slotu: 60, 90 albo 120 minut.',
        };
    }

    return {
        success: true,
        data: {
            schoolUuid,
            instructorUuid:
                getRequiredString(formData, 'instructorUuid') || undefined,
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
    const schoolUuid = getRequiredString(formData, 'schoolUuid');
    const slotUuid = getRequiredString(formData, 'slotUuid');

    if (!schoolUuid || !slotUuid) {
        return {
            success: false,
            message: 'Nie udało się rozpoznać slotu do ukrycia.',
        };
    }

    return { success: true, data: { schoolUuid, slotUuid } };
};

const createBookableSlotsMutation = createMutationAction<
    CreateBookableSlotsInput,
    Response
>({
    parse: parseCreateBookableSlotsInput,
    mutate: ({ schoolUuid, ...payload }) =>
        api.post(
            schoolsApiPaths.membershipCalendarBookableSlots.format({
                schoolUuid,
            }),
            payload,
        ),
    isSuccess: responseSucceeded,
    failure: async ({ result }) => ({
        success: false,
        message: await parseApiErrorMessage(result, CREATE_SLOT_ERROR_MESSAGE),
    }),
    revalidate: ({ input }) => getCalendarPaths(input.schoolUuid),
    success: async ({ result }) => {
        const payload = (await result.json().catch(() => null)) as {
            createdCount?: number;
        } | null;
        const count = payload?.createdCount ?? 0;

        return {
            success: true,
            message:
                count === 1
                    ? 'Dodano 1 slot rezerwacyjny.'
                    : `Dodano ${count} slotów rezerwacyjnych.`,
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
    mutate: ({ schoolUuid, slotUuid }) =>
        api.del(
            schoolsApiPaths.membershipCalendarBookableSlot.format({
                schoolUuid,
                slotUuid,
            }),
        ),
    isSuccess: responseSucceeded,
    failure: async ({ result }) => ({
        success: false,
        message: await parseApiErrorMessage(result, HIDE_SLOT_ERROR_MESSAGE),
    }),
    revalidate: ({ input }) => getCalendarPaths(input.schoolUuid),
    success: () => ({
        success: true,
        message: 'Slot rezerwacyjny został ukryty przed kursantami.',
    }),
    errorMessage: HIDE_SLOT_ERROR_MESSAGE,
    logLabel: 'hideBookableSlotAction',
});

export const createBookableSlotsAction = async (
    previousState: FormState,
    formData: FormData,
): Promise<FormState> => createBookableSlotsMutation(previousState, formData);

export const hideBookableSlotAction = async (
    previousState: FormState,
    formData: FormData,
): Promise<FormState> => hideBookableSlotMutation(previousState, formData);
