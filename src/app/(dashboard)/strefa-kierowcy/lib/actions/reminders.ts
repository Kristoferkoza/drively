'use server';

import { revalidatePaths } from '@/lib/actions';

import {
    createReminderService,
    deleteReminderService,
    updateReminderService,
    type DriverZoneReminderInput,
} from '../api';
import { getReminderRevalidationPaths } from './revalidationPaths';

const getStringValue = (formData: FormData, key: string): string => {
    const value = formData.get(key);
    return typeof value === 'string' ? value.trim() : '';
};

const getOptionalNumberValue = (
    formData: FormData,
    key: string,
): number | null => {
    const value = getStringValue(formData, key);
    if (!value) return null;

    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
};

const getReminderInput = (formData: FormData): DriverZoneReminderInput => {
    const repeatIntervalMonths = getOptionalNumberValue(
        formData,
        'repeatIntervalMonths',
    );

    return {
        title: getStringValue(formData, 'title'),
        reminderType: getStringValue(formData, 'reminderType'),
        dueDate: getStringValue(formData, 'dueDate'),
        notifyDaysBefore:
            getOptionalNumberValue(formData, 'notifyDaysBefore') ?? 7,
        repeatIntervalMonths,
        note: getStringValue(formData, 'note'),
    };
};

export const createReminder = async (formData: FormData): Promise<void> => {
    await createReminderService(getReminderInput(formData));
    revalidatePaths(getReminderRevalidationPaths());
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
