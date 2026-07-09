import {
    CheckCircle2,
    Clock,
    PencilLine,
    XCircle,
    type LucideIcon,
} from 'lucide-react';

import type { BadgeVariant } from '@/components/ui/badge';

import { driverZoneRoutes } from '@/lib/routes';

import type { DriverZoneModerationSubmission } from '../../lib/schemas';
import { getDriverZoneMaterialPriceSummary } from '../../lib/utils';

export const getMySubmissionStatusBadgeVariant = (
    status: DriverZoneModerationSubmission['status'],
): BadgeVariant => {
    switch (status) {
        case 'PUBLISHED':
            return 'success';
        case 'REJECTED':
        case 'ARCHIVED':
            return 'destructive';
        case 'CHANGES_REQUESTED':
            return 'warning';
        case 'PENDING':
            return 'pending';
        default: {
            const _exhaustive: never = status;
            return _exhaustive;
        }
    }
};

export const getMySubmissionStatusDescription = (
    submission: DriverZoneModerationSubmission,
): string => {
    switch (submission.status) {
        case 'PUBLISHED':
            return 'Wpis został zaakceptowany i jest widoczny w Strefie kierowcy.';
        case 'REJECTED':
            return (
                'Zgłoszenie zostało odrzucone. Sprawdź powód i notatkę moderatora ' +
                'przed ponownym przygotowaniem treści.'
            );
        case 'CHANGES_REQUESTED':
            return (
                'Moderator poprosił o poprawki przed publikacją. Sprawdź notatkę, ' +
                'uzupełnij treść i przygotuj poprawioną wersję zgłoszenia.'
            );
        case 'ARCHIVED':
            return 'Wpis został zarchiwizowany i nie jest widoczny na publicznych listach.';
        case 'PENDING':
            return (
                'Zgłoszenie czeka na decyzję moderatora. Po akceptacji pojawi się ' +
                'w odpowiedniej sekcji.'
            );
        default: {
            const _exhaustive: never = submission.status;
            return _exhaustive;
        }
    }
};

export const getMySubmissionDetailsHref = (
    submission: DriverZoneModerationSubmission,
): string | null => {
    if (submission.status !== 'PUBLISHED') return null;

    switch (submission.kind) {
        case 'EDUCATIONAL_MATERIAL':
            return driverZoneRoutes.educationalMaterialDetails.format({
                postUuid: submission.uuid,
            });
        case 'LEGAL_UPDATE':
            return driverZoneRoutes.legalUpdateDetails.format({
                postUuid: submission.uuid,
            });
        case 'JOB_OFFER':
            return driverZoneRoutes.jobOfferDetails.format({
                postUuid: submission.uuid,
            });
        default: {
            const _exhaustive: never = submission.kind;
            return _exhaustive;
        }
    }
};

export const getMySubmissionStatusIcon = (
    status: DriverZoneModerationSubmission['status'],
): LucideIcon => {
    switch (status) {
        case 'PUBLISHED':
            return CheckCircle2;
        case 'CHANGES_REQUESTED':
            return PencilLine;
        case 'REJECTED':
        case 'ARCHIVED':
            return XCircle;
        case 'PENDING':
            return Clock;
        default: {
            const _exhaustive: never = status;
            return _exhaustive;
        }
    }
};

export const getMySubmissionSummary = (
    submission: DriverZoneModerationSubmission,
): string[] => {
    switch (submission.kind) {
        case 'EDUCATIONAL_MATERIAL': {
            const summary = [
                submission.materialTypeLabel,
                submission.learningCategoryLabel,
                getDriverZoneMaterialPriceSummary(submission),
            ];

            return summary.filter((item): item is string => Boolean(item));
        }
        case 'JOB_OFFER': {
            const summary = [
                submission.organizationName,
                submission.city,
                submission.jobOfferTypeLabel,
                submission.jobContractTypeLabel,
            ];

            return summary.filter((item): item is string => Boolean(item));
        }
        case 'LEGAL_UPDATE': {
            const summary = [
                submission.legalScopeLabel,
                submission.legalImpactLevelLabel,
            ];

            return summary.filter((item): item is string => Boolean(item));
        }
        default: {
            const _exhaustive: never = submission.kind;
            return _exhaustive;
        }
    }
};
