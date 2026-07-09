import 'server-only';

import { api } from '@/server';
import { driverZoneApiPaths } from '@/server/api-paths/driver-zone';

import {
    contentReportResponseSchema,
    driverZoneJobAlertSchema,
    driverZoneLegalUpdateSubscriptionSchema,
    driverZonePostSchema,
    driverZoneReminderSchema,
    driverZoneUserPreferencesSchema,
    type ContentReportFormData,
    type ContentReportResponse,
    type DriverZoneJobAlert,
    type DriverZoneLegalUpdateSubscription,
    type DriverZonePost,
    type DriverZoneReminder,
    type DriverZoneUserPreferences,
    type MaterialRatingFormData,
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

export const rateMaterialService = async (
    postUuid: string,
    input: MaterialRatingFormData,
): Promise<DriverZonePost> => {
    const response = await api.post(
        driverZoneApiPaths.materialRating.format({ postUuid }),
        input,
    );

    await ensureDriverZoneMutationResponse(response);

    return driverZonePostSchema.parse(await response.json());
};

export const removeMaterialRatingService = async (
    postUuid: string,
): Promise<DriverZonePost> => {
    const response = await api.del(
        driverZoneApiPaths.materialRating.format({ postUuid }),
    );

    await ensureDriverZoneMutationResponse(response);

    return driverZonePostSchema.parse(await response.json());
};

export const saveJobOfferService = async (
    postUuid: string,
): Promise<DriverZonePost> => {
    const response = await api.post(
        driverZoneApiPaths.savedJobOffer.format({ postUuid }),
    );

    await ensureDriverZoneMutationResponse(response);

    return driverZonePostSchema.parse(await response.json());
};

export const removeSavedJobOfferService = async (
    postUuid: string,
): Promise<void> => {
    const response = await api.del(
        driverZoneApiPaths.savedJobOffer.format({ postUuid }),
    );

    await ensureDriverZoneMutationResponse(response);
};

export const reportDriverZoneContentService = async (
    postUuid: string,
    input: ContentReportFormData,
): Promise<ContentReportResponse> => {
    const response = await api.post(
        driverZoneApiPaths.contentReport.format({ postUuid }),
        input,
    );

    await ensureDriverZoneMutationResponse(
        response,
        'Nie udało się zgłosić treści.',
    );

    return contentReportResponseSchema.parse(await response.json());
};

export interface DriverZoneJobAlertInput {
    name: string;
    city?: string;
    licenseCategory?: string;
    jobOfferType?: string;
    jobContractType?: string;
    jobWorkMode?: string;
    jobExperienceLevel?: string;
    isActive?: boolean;
}

export const createJobAlertService = async (
    input: DriverZoneJobAlertInput,
): Promise<DriverZoneJobAlert> => {
    const response = await api.post(
        driverZoneApiPaths.jobAlerts.format(),
        input,
    );

    await ensureDriverZoneMutationResponse(
        response,
        'Nie udało się zapisać alertu ofert pracy.',
    );

    return driverZoneJobAlertSchema.parse(await response.json());
};

export const updateJobAlertService = async (
    alertUuid: string,
    input: Partial<DriverZoneJobAlertInput>,
): Promise<DriverZoneJobAlert> => {
    const response = await api.patch(
        driverZoneApiPaths.jobAlertDetail.format({ alertUuid }),
        input,
    );

    await ensureDriverZoneMutationResponse(
        response,
        'Nie udało się zapisać alertu ofert pracy.',
    );

    return driverZoneJobAlertSchema.parse(await response.json());
};

export const deleteJobAlertService = async (
    alertUuid: string,
): Promise<void> => {
    const response = await api.del(
        driverZoneApiPaths.jobAlertDetail.format({ alertUuid }),
    );

    await ensureDriverZoneMutationResponse(
        response,
        'Nie udało się usunąć alertu ofert pracy.',
    );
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
        'Nie udało się zapisać subskrypcji aktualizacji prawnych.',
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
        'Nie udało się zapisać subskrypcji aktualizacji prawnych.',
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
        'Nie udało się usunąć subskrypcji aktualizacji prawnych.',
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

export interface DriverZoneUserPreferencesInput {
    city?: string;
    courseStage?: string;
    licenseCategories?: string[];
    topics?: string[];
    learningCategories?: string[];
    jobOfferTypes?: string[];
    interestedInJobOffers?: boolean;
    notifyAboutRecommendations?: boolean;
}

export const updateDriverZoneUserPreferencesService = async (
    input: DriverZoneUserPreferencesInput,
): Promise<DriverZoneUserPreferences> => {
    const response = await api.patch(
        driverZoneApiPaths.preferences.format(),
        input,
    );

    await ensureDriverZoneMutationResponse(
        response,
        'Nie udało się zapisać preferencji Strefy kierowcy.',
    );

    return driverZoneUserPreferencesSchema.parse(await response.json());
};
