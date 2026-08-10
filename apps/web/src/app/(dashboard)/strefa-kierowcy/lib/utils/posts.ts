import { driverZoneRoutes } from '@/lib/routes';

import type { DriverZonePost } from '../schemas';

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
        default: {
            const _exhaustive: never = post.kind;
            return _exhaustive;
        }
    }
};
