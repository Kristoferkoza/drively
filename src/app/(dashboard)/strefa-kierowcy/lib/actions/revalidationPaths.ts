import { driverZoneRoutes } from '@/lib/routes';

import type { DriverZonePostKind } from '../schemas';

const getDriverZonePostDetailsPath = (
    kind: DriverZonePostKind,
    postUuid: string,
): string => {
    if (kind === 'EDUCATIONAL_MATERIAL') {
        return driverZoneRoutes.educationalMaterialDetails.format({ postUuid });
    }

    if (kind === 'LEGAL_UPDATE') {
        return driverZoneRoutes.legalUpdateDetails.format({ postUuid });
    }

    return driverZoneRoutes.jobOfferDetails.format({ postUuid });
};

const getDriverZoneKindListPath = (kind: DriverZonePostKind): string => {
    if (kind === 'EDUCATIONAL_MATERIAL') {
        return driverZoneRoutes.educationalMaterials.format();
    }

    if (kind === 'LEGAL_UPDATE') {
        return driverZoneRoutes.legalUpdates.format();
    }

    return driverZoneRoutes.jobOffers.format();
};

export const getContentReportRevalidationPaths = (
    kind: DriverZonePostKind,
    postUuid: string,
): string[] => [
    driverZoneRoutes.hub.format(),
    getDriverZoneKindListPath(kind),
    getDriverZonePostDetailsPath(kind, postUuid),
];

export const getMaterialProgressRevalidationPaths = (
    postUuid: string,
): string[] => [
    driverZoneRoutes.hub.format(),
    driverZoneRoutes.educationalMaterials.format(),
    driverZoneRoutes.savedEducationalMaterials.format(),
    driverZoneRoutes.completedEducationalMaterials.format(),
    driverZoneRoutes.educationalMaterialDetails.format({ postUuid }),
];

export const getJobOfferSaveRevalidationPaths = (
    postUuid: string,
): string[] => [
    driverZoneRoutes.hub.format(),
    driverZoneRoutes.jobOffers.format(),
    driverZoneRoutes.savedJobOffers.format(),
    driverZoneRoutes.jobOfferDetails.format({ postUuid }),
];

export const getJobOfferRenewalRevalidationPaths = (
    postUuid: string,
): string[] => [
    driverZoneRoutes.hub.format(),
    driverZoneRoutes.mySubmissions.format(),
    driverZoneRoutes.jobOffers.format(),
    driverZoneRoutes.jobOfferDetails.format({ postUuid }),
];

export const getSubmissionModerationRevalidationPaths = (): string[] => [
    driverZoneRoutes.moderationSubmissions.format(),
    driverZoneRoutes.hub.format(),
    driverZoneRoutes.educationalMaterials.format(),
    driverZoneRoutes.legalUpdates.format(),
    driverZoneRoutes.jobOffers.format(),
];

export const getReportModerationRevalidationPaths = (): string[] => [
    driverZoneRoutes.moderationReports.format(),
    driverZoneRoutes.hub.format(),
    driverZoneRoutes.educationalMaterials.format(),
    driverZoneRoutes.legalUpdates.format(),
    driverZoneRoutes.jobOffers.format(),
];

export const getJobAlertRevalidationPaths = (): string[] => [
    driverZoneRoutes.jobOffers.format(),
    driverZoneRoutes.jobAlerts.format(),
];

export const getLegalUpdateSubscriptionRevalidationPaths = (): string[] => [
    driverZoneRoutes.legalUpdates.format(),
    driverZoneRoutes.legalUpdateSubscriptions.format(),
];

export const getReminderRevalidationPaths = (): string[] => [
    driverZoneRoutes.afterPassing.format(),
    driverZoneRoutes.driverReminders.format(),
];
