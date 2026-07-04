import {
    BellRing,
    BookmarkCheck,
    CheckCircle2,
    ClipboardList,
    type LucideIcon,
} from 'lucide-react';

import { driverZoneRoutes } from '@/lib/routes';

import type { DriverZonePostKind } from '../../lib/schemas';

export interface DriverZoneHeaderLink {
    href: string;
    label: string;
    icon: LucideIcon;
}

export interface DriverZoneHeaderPrimaryAction {
    href: string;
    label: string;
}

/**
 * Akcje drugorzedne headera listy (na mobile chowane do menu "Wiecej",
 * na desktopie widoczne jako przyciski). Kolejnosc = kolejnosc renderu.
 */
export const getDriverZoneHeaderSecondaryActions = (
    kind: DriverZonePostKind,
): DriverZoneHeaderLink[] => {
    switch (kind) {
        case 'EDUCATIONAL_MATERIAL':
            return [
                {
                    href: driverZoneRoutes.savedEducationalMaterials.format(),
                    label: 'Moja lista',
                    icon: BookmarkCheck,
                },
                {
                    href: driverZoneRoutes.completedEducationalMaterials.format(),
                    label: 'Przerobione',
                    icon: CheckCircle2,
                },
                {
                    href: driverZoneRoutes.mySubmissions.format(),
                    label: 'Moje zgloszenia',
                    icon: ClipboardList,
                },
            ];
        case 'JOB_OFFER':
            return [
                {
                    href: driverZoneRoutes.savedJobOffers.format(),
                    label: 'Zapisane oferty',
                    icon: BookmarkCheck,
                },
                {
                    href: driverZoneRoutes.jobAlerts.format(),
                    label: 'Alerty ofert',
                    icon: BellRing,
                },
                {
                    href: driverZoneRoutes.mySubmissions.format(),
                    label: 'Moje zgloszenia',
                    icon: ClipboardList,
                },
            ];
        case 'LEGAL_UPDATE':
            return [];
        default: {
            const _exhaustive: never = kind;
            return _exhaustive;
        }
    }
};

/**
 * Akcja glowna headera listy (submission), na mobile zawsze widoczna obok menu.
 * LEGAL_UPDATE nie ma submission.
 */
export const getDriverZoneHeaderPrimaryAction = (
    kind: DriverZonePostKind,
): DriverZoneHeaderPrimaryAction | null => {
    switch (kind) {
        case 'EDUCATIONAL_MATERIAL':
            return {
                href: driverZoneRoutes.educationalMaterialSubmission.format(),
                label: 'Zglos material',
            };
        case 'JOB_OFFER':
            return {
                href: driverZoneRoutes.jobOfferSubmission.format(),
                label: 'Zglos oferte',
            };
        case 'LEGAL_UPDATE':
            return null;
        default: {
            const _exhaustive: never = kind;
            return _exhaustive;
        }
    }
};
