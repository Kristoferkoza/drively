import { FileText, GraduationCap } from 'lucide-react';

import { BRAND_NAME } from '@/lib/brand';
import { driverZoneRoutes } from '@/lib/routes';

import type { DriverZonePostKind } from '../schemas';
import type { DriverZoneSectionDefinition } from './definitions';

const DRIVER_ZONE_EDUCATIONAL_MATERIALS_SECTION: DriverZoneSectionDefinition = {
    kind: 'EDUCATIONAL_MATERIAL',
    title: 'Materiały edukacyjne',
    description:
        'Nagrania, poradniki i dodatkowe materiały od instruktorów oraz twórców związanych z nauką jazdy.',
    detailsDescription:
        'Sprawdzone materiały, nagrania i poradniki, które pomagają utrwalić wiedzę z kursu oraz przygotować się do egzaminu.',
    icon: GraduationCap,
    color: 'navy',
    href: driverZoneRoutes.educationalMaterials.format(),
    actionLabel: 'Przejdź do materiałów',
    emptyTitle: 'Brak opublikowanych materiałów',
    emptyDescription:
        'Po akceptacji przez moderację nowe materiały edukacyjne pojawią się w tej sekcji.',
    badgeVariant: 'default',
    detailsHref: (postUuid) =>
        driverZoneRoutes.educationalMaterialDetails.format({ postUuid }),
};

const DRIVER_ZONE_LEGAL_UPDATES_SECTION: DriverZoneSectionDefinition = {
    kind: 'LEGAL_UPDATE',
    title: 'Aktualności prawne',
    description:
        'Redakcyjne komunikaty o zmianach w przepisach, egzaminach i formalnościach dla kandydatów na kierowców.',
    detailsDescription: `Komunikaty administracji ${BRAND_NAME} o zmianach w przepisach, egzaminach, formalnościach i wymaganiach dla kierowców.`,
    icon: FileText,
    color: 'blue',
    href: driverZoneRoutes.legalUpdates.format(),
    actionLabel: 'Przejdź do aktualności',
    emptyTitle: 'Brak aktualności prawnych',
    emptyDescription: `Nowe komunikaty pojawią się tutaj po publikacji przez administrację ${BRAND_NAME}.`,
    badgeVariant: 'pending',
    detailsHref: (postUuid) =>
        driverZoneRoutes.legalUpdateDetails.format({ postUuid }),
};

// Everything that differs by post kind lives in these two definitions.
export const getDriverZoneSectionByKind = (
    kind: DriverZonePostKind,
): DriverZoneSectionDefinition => {
    switch (kind) {
        case 'EDUCATIONAL_MATERIAL':
            return DRIVER_ZONE_EDUCATIONAL_MATERIALS_SECTION;
        case 'LEGAL_UPDATE':
            return DRIVER_ZONE_LEGAL_UPDATES_SECTION;
        default: {
            const _exhaustive: never = kind;
            return _exhaustive;
        }
    }
};
