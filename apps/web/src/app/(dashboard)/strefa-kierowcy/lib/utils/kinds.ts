import {
    BriefcaseBusiness,
    FileText,
    GraduationCap,
    type LucideIcon,
} from 'lucide-react';

import type { BadgeVariant } from '@/components/ui/badge';

import type { DriverZonePostKind } from '../schemas';

export const getDriverZoneKindBadgeVariant = (
    kind: DriverZonePostKind,
): BadgeVariant => {
    switch (kind) {
        case 'EDUCATIONAL_MATERIAL':
            return 'secondary';
        case 'LEGAL_UPDATE':
            return 'pending';
        case 'JOB_OFFER':
            return 'success';
        default: {
            const _exhaustive: never = kind;
            return _exhaustive;
        }
    }
};

export const getDriverZoneKindIcon = (kind: DriverZonePostKind): LucideIcon => {
    switch (kind) {
        case 'EDUCATIONAL_MATERIAL':
            return GraduationCap;
        case 'LEGAL_UPDATE':
            return FileText;
        case 'JOB_OFFER':
            return BriefcaseBusiness;
        default: {
            const _exhaustive: never = kind;
            return _exhaustive;
        }
    }
};
