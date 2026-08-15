'use server';

import { createMutationAction, revalidatePaths } from '@/lib/actions';

import {
    createReminderService,
    deleteReminderService,
    updateReminderService,
} from '../api';
import type {
    DriverZoneReminder,
    ReminderFormData,
    ReminderFormField,
    ReminderFormState,
} from '../schemas';
import { getDriverZoneErrorFormState } from './errorState';
import { getReminderFormInput } from './parsers';
import { getReminderRevalidationPaths } from './revalidationPaths';

const INVALID_REMINDER_DATA_MESSAGE = 'Nieprawidłowe dane przypomnienia.';
const UNEXPECTED_REMINDER_ERROR_MESSAGE =
    'Nie udało się zapisać przypomnienia.';

const REMINDER_FIELD_MAP: Partial<Record<string, ReminderFormField>> = {
    title: 'title',
    reminderType: 'reminderType',
    dueDate: 'dueDate',
    notifyDaysBefore: 'notifyDaysBefore',
    repeatIntervalMonths: 'repeatIntervalMonths',
    note: 'note',
};

const createReminderMutation = createMutationAction<
    ReminderFormData,
    DriverZoneReminder,
    ReminderFormState
>({
    parse: getReminderFormInput,
    mutate: createReminderService,
    revalidate: () => getReminderRevalidationPaths(),
    success: () => ({
        success: true,
        message: 'Przypomnienie zostało dodane.',
    }),
    catchError: ({ error }) =>
        getDriverZoneErrorFormState(
            error,
            UNEXPECTED_REMINDER_ERROR_MESSAGE,
            REMINDER_FIELD_MAP,
        ),
    invalidMessage: INVALID_REMINDER_DATA_MESSAGE,
    errorMessage: UNEXPECTED_REMINDER_ERROR_MESSAGE,
    logLabel: 'createReminder',
});

export const createReminder = async (
    previousState: ReminderFormState,
    formData: FormData,
): Promise<ReminderFormState> => {
    return await createReminderMutation(previousState, formData);
};

export const toggleReminder = async (
    reminderUuid: string,
    isActive: boolean,
    _formData?: FormData,
): Promise<void> => {
    await updateReminderService(reminderUuid, { isActive });
    revalidatePaths(getReminderRevalidationPaths());
};

export const completeReminder = async (
    reminderUuid: string,
    _formData?: FormData,
): Promise<void> => {
    await updateReminderService(reminderUuid, { isCompleted: true });
    revalidatePaths(getReminderRevalidationPaths());
};

export const deleteReminder = async (
    reminderUuid: string,
    _formData?: FormData,
): Promise<void> => {
    await deleteReminderService(reminderUuid);
    revalidatePaths(getReminderRevalidationPaths());
};
