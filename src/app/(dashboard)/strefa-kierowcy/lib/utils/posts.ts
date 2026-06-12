import { driverZoneRoutes } from '@/lib/routes';

import type { DriverZonePost } from '../schemas';

export const getDriverZonePostExternalActionLabel = (
    post: DriverZonePost,
): string => {
    switch (post.kind) {
        case 'EDUCATIONAL_MATERIAL':
            return 'Przejdź do materiału';
        case 'LEGAL_UPDATE':
            return 'Zobacz szczegóły';
        case 'JOB_OFFER':
            return 'Zobacz ofertę pracy';
        default: {
            const _exhaustive: never = post.kind;
            return _exhaustive;
        }
    }
};

export const getDriverZonePostDetailsHref = (post: DriverZonePost): string => {
    switch (post.kind) {
        case 'EDUCATIONAL_MATERIAL':
            return driverZoneRoutes.educationalMaterialDetails.format({
                postUuid: post.uuid,
            });
        case 'LEGAL_UPDATE':
            return driverZoneRoutes.legalUpdateDetails.format({
                postUuid: post.uuid,
            });
        case 'JOB_OFFER':
            return driverZoneRoutes.jobOfferDetails.format({
                postUuid: post.uuid,
            });
        default: {
            const _exhaustive: never = post.kind;
            return _exhaustive;
        }
    }
};
