import { FileText, GraduationCap, type LucideIcon } from 'lucide-react';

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
        default: {
            const _exhaustive: never = kind;
            return _exhaustive;
        }
    }
};
