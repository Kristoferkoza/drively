import {
    BriefcaseBusiness,
    FileText,
    GraduationCap,
    type LucideIcon,
} from 'lucide-react';

import type { BadgeVariant } from '@/components/ui/badge';

import type { DriverZonePostKind } from '../schemas';

export const getDriverZoneKindLabel = (kind: DriverZonePostKind): string => {
    switch (kind) {
        case 'EDUCATIONAL_MATERIAL':
            return 'Materiały edukacyjne';
        case 'LEGAL_UPDATE':
            return 'Aktualności prawne';
        case 'JOB_OFFER':
            return 'Oferty pracy';
        default: {
            const _exhaustive: never = kind;
            return _exhaustive;
        }
    }
};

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
