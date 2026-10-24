import 'server-only';

import { api } from '@/server';
import { driverZoneApiPaths } from '@/server/api-paths/driver-zone';

import {
    driverZoneLegalUpdateSubscriptionSchema,
    driverZonePostSchema,
    driverZoneReminderSchema,
    type DriverZoneLegalUpdateSubscription,
    type DriverZonePost,
    type DriverZoneReminder,
} from '../schemas';
import { ensureDriverZoneMutationResponse } from './errors';

export const saveMaterialService = async (
    postUuid: string,
): Promise<DriverZonePost> => {
    const response = await api.post(
        driverZoneApiPaths.savedMaterial.format({ postUuid }),
    );

    await ensureDriverZoneMutationResponse(response);

    return driverZonePostSchema.parse(await response.json());
};

export const removeSavedMaterialService = async (
    postUuid: string,
): Promise<void> => {
    const response = await api.del(
        driverZoneApiPaths.savedMaterial.format({ postUuid }),
    );

    await ensureDriverZoneMutationResponse(response);
};

export const completeMaterialService = async (
    postUuid: string,
): Promise<DriverZonePost> => {
    const response = await api.post(
        driverZoneApiPaths.completedMaterial.format({ postUuid }),
    );

    await ensureDriverZoneMutationResponse(response);

    return driverZonePostSchema.parse(await response.json());
};

export const removeCompletedMaterialService = async (
    postUuid: string,
): Promise<void> => {
    const response = await api.del(
        driverZoneApiPaths.completedMaterial.format({ postUuid }),
    );

    await ensureDriverZoneMutationResponse(response);
};

export interface DriverZoneLegalUpdateSubscriptionInput {
    name: string;
    city?: string;
    licenseCategory?: string;
    legalScope?: string;
    legalImpactLevel?: string;
    importantOnly?: boolean;
    isActive?: boolean;
}

export const createLegalUpdateSubscriptionService = async (
    input: DriverZoneLegalUpdateSubscriptionInput,
): Promise<DriverZoneLegalUpdateSubscription> => {
    const response = await api.post(
        driverZoneApiPaths.legalUpdateSubscriptions.format(),
        input,
    );

    await ensureDriverZoneMutationResponse(
        response,
        'Nie udało się zapisać powiadomienia o zmianach prawnych.',
    );

    return driverZoneLegalUpdateSubscriptionSchema.parse(await response.json());
};

export const updateLegalUpdateSubscriptionService = async (
    subscriptionUuid: string,
    input: Partial<DriverZoneLegalUpdateSubscriptionInput>,
): Promise<DriverZoneLegalUpdateSubscription> => {
    const response = await api.patch(
        driverZoneApiPaths.legalUpdateSubscriptionDetail.format({
            subscriptionUuid,
        }),
        input,
    );

    await ensureDriverZoneMutationResponse(
        response,
        'Nie udało się zapisać powiadomienia o zmianach prawnych.',
    );

    return driverZoneLegalUpdateSubscriptionSchema.parse(await response.json());
};

export const deleteLegalUpdateSubscriptionService = async (
    subscriptionUuid: string,
): Promise<void> => {
    const response = await api.del(
        driverZoneApiPaths.legalUpdateSubscriptionDetail.format({
            subscriptionUuid,
        }),
    );

    await ensureDriverZoneMutationResponse(
        response,
        'Nie udało się usunąć powiadomienia o zmianach prawnych.',
    );
};

export interface DriverZoneReminderInput {
    title: string;
    reminderType?: string;
    dueDate?: string;
    notifyDaysBefore?: number;
    repeatIntervalMonths?: number | null;
    note?: string;
    isActive?: boolean;
    isCompleted?: boolean;
}

export const createReminderService = async (
    input: DriverZoneReminderInput,
): Promise<DriverZoneReminder> => {
    const response = await api.post(
        driverZoneApiPaths.reminders.format(),
        input,
    );

    await ensureDriverZoneMutationResponse(
        response,
        'Nie udało się zapisać przypomnienia.',
    );

    return driverZoneReminderSchema.parse(await response.json());
};

export const updateReminderService = async (
    reminderUuid: string,
    input: Partial<DriverZoneReminderInput>,
): Promise<DriverZoneReminder> => {
    const response = await api.patch(
        driverZoneApiPaths.reminderDetail.format({ reminderUuid }),
        input,
    );

    await ensureDriverZoneMutationResponse(
        response,
        'Nie udało się zapisać przypomnienia.',
    );

    return driverZoneReminderSchema.parse(await response.json());
};

export const deleteReminderService = async (
    reminderUuid: string,
): Promise<void> => {
    const response = await api.del(
        driverZoneApiPaths.reminderDetail.format({ reminderUuid }),
    );

    await ensureDriverZoneMutationResponse(
        response,
        'Nie udało się usunąć przypomnienia.',
    );
};
