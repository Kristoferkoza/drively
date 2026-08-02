'use server';

import type { FormState } from '@/types/formState';

import {
    createJobAlert as createJobAlertAction,
    deleteJobAlert as deleteJobAlertAction,
    toggleJobAlert as toggleJobAlertAction,
} from './actions/jobAlerts';
import {
    removeSavedJobOffer as removeSavedJobOfferAction,
    saveJobOffer as saveJobOfferAction,
} from './actions/jobOfferInteractions';
import {
    createLegalUpdateSubscription as createLegalUpdateSubscriptionAction,
    deleteLegalUpdateSubscription as deleteLegalUpdateSubscriptionAction,
    toggleLegalUpdateSubscription as toggleLegalUpdateSubscriptionAction,
} from './actions/legalUpdateSubscriptions';
import {
    completeMaterial as completeMaterialAction,
    rateMaterial as rateMaterialAction,
    removeCompletedMaterial as removeCompletedMaterialAction,
    removeMaterialRating as removeMaterialRatingAction,
    removeSavedMaterial as removeSavedMaterialAction,
    saveMaterial as saveMaterialAction,
} from './actions/materialInteractions';
import {
    resolveDriverZoneReports as resolveDriverZoneReportsAction,
    resolveDriverZoneSubmission as resolveDriverZoneSubmissionAction,
    reviseDriverZoneDraft as reviseDriverZoneDraftAction,
} from './actions/moderation';
import { updateDriverZoneUserPreferences as updateDriverZoneUserPreferencesAction } from './actions/preferences';
import {
    completeReminder as completeReminderAction,
    createReminder as createReminderAction,
    deleteReminder as deleteReminderAction,
    toggleReminder as toggleReminderAction,
} from './actions/reminders';
import { reportDriverZoneContent as reportDriverZoneContentAction } from './actions/reports';
import {
    renewJobOffer as renewJobOfferAction,
    submitEducationalMaterial as submitEducationalMaterialAction,
    submitJobOffer as submitJobOfferAction,
} from './actions/submissions';
import type {
    DraftRevisionFormState,
    DriverZonePostKind,
    JobAlertFormState,
    LegalUpdateSubscriptionFormState,
    ReminderFormState,
    ReportModerationFormState,
    SubmissionModerationFormState,
} from './schemas';

export const saveMaterial = async (
    postUuid: string,
    formData?: FormData,
): Promise<void> => {
    await saveMaterialAction(postUuid, formData);
};

export const removeSavedMaterial = async (
    postUuid: string,
    formData?: FormData,
): Promise<void> => {
    await removeSavedMaterialAction(postUuid, formData);
};

export const completeMaterial = async (
    postUuid: string,
    formData?: FormData,
): Promise<void> => {
    await completeMaterialAction(postUuid, formData);
};

export const removeCompletedMaterial = async (
    postUuid: string,
    formData?: FormData,
): Promise<void> => {
    await removeCompletedMaterialAction(postUuid, formData);
};

export const rateMaterial = async (
    postUuid: string,
    formData: FormData,
): Promise<void> => {
    await rateMaterialAction(postUuid, formData);
};

export const removeMaterialRating = async (
    postUuid: string,
    formData?: FormData,
): Promise<void> => {
    await removeMaterialRatingAction(postUuid, formData);
};

export const createJobAlert = async (
    previousState: JobAlertFormState,
    formData: FormData,
): Promise<JobAlertFormState> => {
    return await createJobAlertAction(previousState, formData);
};

export const toggleJobAlert = async (
    alertUuid: string,
    isActive: boolean,
    formData?: FormData,
): Promise<void> => {
    await toggleJobAlertAction(alertUuid, isActive, formData);
};

export const deleteJobAlert = async (
    alertUuid: string,
    formData?: FormData,
): Promise<void> => {
    await deleteJobAlertAction(alertUuid, formData);
};

export const createReminder = async (
    previousState: ReminderFormState,
    formData: FormData,
): Promise<ReminderFormState> => {
    return await createReminderAction(previousState, formData);
};

export const toggleReminder = async (
    reminderUuid: string,
    isActive: boolean,
    formData?: FormData,
): Promise<void> => {
    await toggleReminderAction(reminderUuid, isActive, formData);
};

export const completeReminder = async (
    reminderUuid: string,
    formData?: FormData,
): Promise<void> => {
    await completeReminderAction(reminderUuid, formData);
};

export const deleteReminder = async (
    reminderUuid: string,
    formData?: FormData,
): Promise<void> => {
    await deleteReminderAction(reminderUuid, formData);
};

export const createLegalUpdateSubscription = async (
    previousState: LegalUpdateSubscriptionFormState,
    formData: FormData,
): Promise<LegalUpdateSubscriptionFormState> => {
    return await createLegalUpdateSubscriptionAction(previousState, formData);
};

export const toggleLegalUpdateSubscription = async (
    subscriptionUuid: string,
    isActive: boolean,
    formData?: FormData,
): Promise<void> => {
    await toggleLegalUpdateSubscriptionAction(
        subscriptionUuid,
        isActive,
        formData,
    );
};

export const deleteLegalUpdateSubscription = async (
    subscriptionUuid: string,
    formData?: FormData,
): Promise<void> => {
    await deleteLegalUpdateSubscriptionAction(subscriptionUuid, formData);
};

export const saveJobOffer = async (
    postUuid: string,
    formData?: FormData,
): Promise<void> => {
    await saveJobOfferAction(postUuid, formData);
};

export const removeSavedJobOffer = async (
    postUuid: string,
    formData?: FormData,
): Promise<void> => {
    await removeSavedJobOfferAction(postUuid, formData);
};

export const reportDriverZoneContent = async (
    postUuid: string,
    kind: DriverZonePostKind,
    previousState: FormState,
    formData: FormData,
): Promise<FormState> => {
    return await reportDriverZoneContentAction(
        postUuid,
        kind,
        previousState,
        formData,
    );
};

export const updateDriverZoneUserPreferences = async (
    previousState: FormState,
    formData: FormData,
): Promise<FormState> => {
    return await updateDriverZoneUserPreferencesAction(previousState, formData);
};

export const resolveDriverZoneReports = async (
    postUuid: string,
    previousState: ReportModerationFormState,
    formData: FormData,
): Promise<ReportModerationFormState> => {
    return await resolveDriverZoneReportsAction(
        postUuid,
        previousState,
        formData,
    );
};

export const resolveDriverZoneSubmission = async (
    postUuid: string,
    previousState: SubmissionModerationFormState,
    formData: FormData,
): Promise<SubmissionModerationFormState> => {
    return await resolveDriverZoneSubmissionAction(
        postUuid,
        previousState,
        formData,
    );
};

export const renewJobOffer = async (
    postUuid: string,
    formData?: FormData,
): Promise<void> => {
    await renewJobOfferAction(postUuid, formData);
};

export const submitEducationalMaterial = async (
    previousState: FormState,
    formData: FormData,
): Promise<FormState> => {
    return await submitEducationalMaterialAction(previousState, formData);
};

export const submitJobOffer = async (
    previousState: FormState,
    formData: FormData,
): Promise<FormState> => {
    return await submitJobOfferAction(previousState, formData);
};

export const reviseDriverZoneDraft = async (
    postUuid: string,
    previousState: DraftRevisionFormState,
    formData: FormData,
): Promise<DraftRevisionFormState> => {
    return await reviseDriverZoneDraftAction(postUuid, previousState, formData);
};
