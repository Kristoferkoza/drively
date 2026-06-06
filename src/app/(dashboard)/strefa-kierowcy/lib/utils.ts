import {
    BriefcaseBusiness,
    FileText,
    GraduationCap,
    type LucideIcon,
} from 'lucide-react';

import type { BgIconColor } from '@/components/BgIcon';
import type { BadgeVariant } from '@/components/ui/badge';

import { driverZoneRoutes } from '@/lib/routes';

import type { DriverZonePost, DriverZonePostKind } from './schemas';

export interface DriverZoneSectionDefinition {
    kind: DriverZonePostKind;
    title: string;
    description: string;
    detailsDescription: string;
    icon: LucideIcon;
    color: BgIconColor;
    href: string;
    actionLabel: string;
    emptyTitle: string;
    emptyDescription: string;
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

const DRIVER_ZONE_EDUCATIONAL_MATERIALS_SECTION: DriverZoneSectionDefinition = {
    kind: 'EDUCATIONAL_MATERIAL',
    title: 'Materiały edukacyjne',
    description:
        'Nagrania, poradniki i dodatkowe materiały od instruktorów oraz twórców związanych z nauką jazdy.',
    detailsDescription:
        'Sprawdzone materiały, nagrania i poradniki, które pomagają utrwalić wiedzę z kursu oraz przygotować się do egzaminu.',
    icon: GraduationCap,
    color: 'purple',
    href: driverZoneRoutes.educationalMaterials.format(),
    actionLabel: 'Przejdź do materiałów',
    emptyTitle: 'Brak opublikowanych materiałów',
    emptyDescription:
        'Po akceptacji przez moderację nowe materiały edukacyjne pojawią się w tej sekcji.',
};

const DRIVER_ZONE_LEGAL_UPDATES_SECTION: DriverZoneSectionDefinition = {
    kind: 'LEGAL_UPDATE',
    title: 'Aktualności prawne',
    description:
        'Redakcyjne komunikaty o zmianach w przepisach, egzaminach i formalnościach dla kandydatów na kierowców.',
    detailsDescription:
        'Komunikaty administracji Drively o zmianach w przepisach, egzaminach, formalnościach i wymaganiach dla kierowców.',
    icon: FileText,
    color: 'blue',
    href: driverZoneRoutes.legalUpdates.format(),
    actionLabel: 'Przejdź do aktualności',
    emptyTitle: 'Brak aktualności prawnych',
    emptyDescription:
        'Nowe komunikaty pojawią się tutaj po publikacji przez administrację Drively.',
};

const DRIVER_ZONE_JOB_OFFERS_SECTION: DriverZoneSectionDefinition = {
    kind: 'JOB_OFFER',
    title: 'Oferty pracy',
    description:
        'Ogłoszenia od firm transportowych, logistycznych i przewozowych dla osób z uprawnieniami kierowcy.',
    detailsDescription:
        'Zweryfikowane ogłoszenia od firm transportowych, logistycznych, kurierskich i przewozowych.',
    icon: BriefcaseBusiness,
    color: 'green',
    href: driverZoneRoutes.jobOffers.format(),
    actionLabel: 'Przejdź do ofert pracy',
    emptyTitle: 'Brak opublikowanych ofert pracy',
    emptyDescription:
        'Po akceptacji przez moderację nowe oferty pracy pojawią się w tej sekcji.',
};

export const DRIVER_ZONE_SECTIONS: DriverZoneSectionDefinition[] = [
    DRIVER_ZONE_EDUCATIONAL_MATERIALS_SECTION,
    DRIVER_ZONE_LEGAL_UPDATES_SECTION,
    DRIVER_ZONE_JOB_OFFERS_SECTION,
];

export const getDriverZoneSectionByKind = (
    kind: DriverZonePostKind,
): DriverZoneSectionDefinition => {
    switch (kind) {
        case 'EDUCATIONAL_MATERIAL':
            return DRIVER_ZONE_EDUCATIONAL_MATERIALS_SECTION;
        case 'LEGAL_UPDATE':
            return DRIVER_ZONE_LEGAL_UPDATES_SECTION;
        case 'JOB_OFFER':
            return DRIVER_ZONE_JOB_OFFERS_SECTION;
        default: {
            const _exhaustive: never = kind;
            return _exhaustive;
        }
    }
};
