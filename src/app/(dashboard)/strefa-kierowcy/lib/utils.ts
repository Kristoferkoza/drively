import {
    BriefcaseBusiness,
    FileText,
    GraduationCap,
    type LucideIcon,
} from 'lucide-react';

import type { BgIconColor } from '@/components/BgIcon';
import type { BadgeVariant } from '@/components/ui/badge';

import type { DriverZonePost, DriverZonePostKind } from './schemas';

export interface DriverZoneSectionDefinition {
    kind: DriverZonePostKind;
    title: string;
    description: string;
    icon: LucideIcon;
    color: BgIconColor;
}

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

export const DRIVER_ZONE_SECTIONS: DriverZoneSectionDefinition[] = [
    {
        kind: 'EDUCATIONAL_MATERIAL',
        title: 'Materiały edukacyjne',
        description:
            'Nagrania, poradniki i dodatkowe materiały od instruktorów oraz twórców związanych z nauką jazdy.',
        icon: GraduationCap,
        color: 'purple',
    },
    {
        kind: 'LEGAL_UPDATE',
        title: 'Aktualności prawne',
        description:
            'Redakcyjne komunikaty o zmianach w przepisach, egzaminach i formalnościach dla kandydatów na kierowców.',
        icon: FileText,
        color: 'blue',
    },
    {
        kind: 'JOB_OFFER',
        title: 'Oferty pracy',
        description:
            'Ogłoszenia od firm transportowych, logistycznych i przewozowych dla osób z uprawnieniami kierowcy.',
        icon: BriefcaseBusiness,
        color: 'green',
    },
];

export const getDriverZoneSectionPosts = (
    posts: DriverZonePost[],
    kind: DriverZonePostKind,
): DriverZonePost[] => posts.filter((post) => post.kind === kind);
