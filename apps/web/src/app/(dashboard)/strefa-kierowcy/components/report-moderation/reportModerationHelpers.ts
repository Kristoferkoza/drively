import type { BadgeVariant } from '@/components/ui/badge';

import { driverZoneRoutes } from '@/lib/routes';

import type {
    DriverZoneModerationPost,
    DriverZonePostKind,
} from '../../lib/schemas';

export const getReportModerationStatusBadgeVariant = (
    status: DriverZoneModerationPost['status'],
): BadgeVariant => {
    switch (status) {
        case 'PUBLISHED':
            return 'success';
        case 'ARCHIVED':
        case 'REJECTED':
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

export const getReportModerationDetailsHref = (
    kind: DriverZonePostKind,
    postUuid: string,
): string => {
    switch (kind) {
        case 'EDUCATIONAL_MATERIAL':
            return driverZoneRoutes.educationalMaterialDetails.format({
                postUuid,
            });
        case 'LEGAL_UPDATE':
            return driverZoneRoutes.legalUpdateDetails.format({ postUuid });
        case 'JOB_OFFER':
            return driverZoneRoutes.jobOfferDetails.format({ postUuid });
        default: {
            const _exhaustive: never = kind;
            return _exhaustive;
        }
    }
};
