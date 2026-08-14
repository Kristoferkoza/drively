import { driverZoneRoutes, editorialRoutes } from '@/lib/routes';

export const getMaterialProgressRevalidationPaths = (
    postUuid: string,
): string[] => [
    driverZoneRoutes.hub.format(),
    driverZoneRoutes.educationalMaterials.format(),
    driverZoneRoutes.savedEducationalMaterials.format(),
    driverZoneRoutes.completedEducationalMaterials.format(),
    driverZoneRoutes.educationalMaterialDetails.format({ postUuid }),
];

export const getSubmissionModerationRevalidationPaths = (): string[] => [
    editorialRoutes.submissions.format(),
    driverZoneRoutes.hub.format(),
    driverZoneRoutes.educationalMaterials.format(),
    driverZoneRoutes.legalUpdates.format(),
];

export const getLegalUpdateSubscriptionRevalidationPaths = (): string[] => [
    driverZoneRoutes.legalUpdates.format(),
    driverZoneRoutes.legalUpdateSubscriptions.format(),
];

export const getReminderRevalidationPaths = (): string[] => [
    driverZoneRoutes.afterPassing.format(),
    driverZoneRoutes.driverReminders.format(),
];
