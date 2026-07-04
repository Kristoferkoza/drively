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
 * Akcje drugorzędne headera listy (na mobile chowane do menu "Więcej",
 * na desktopie widoczne jako przyciski). Kolejność = kolejność renderu.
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
                    label: 'Moje zgłoszenia',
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
                    label: 'Moje zgłoszenia',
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
 * Akcja główna headera listy (submission), na mobile zawsze widoczna obok menu.
 * LEGAL_UPDATE nie ma submission.
 */
export const getDriverZoneHeaderPrimaryAction = (
    kind: DriverZonePostKind,
): DriverZoneHeaderPrimaryAction | null => {
    switch (kind) {
        case 'EDUCATIONAL_MATERIAL':
            return {
                href: driverZoneRoutes.educationalMaterialSubmission.format(),
                label: 'Zgłoś materiał',
            };
        case 'JOB_OFFER':
            return {
                href: driverZoneRoutes.jobOfferSubmission.format(),
                label: 'Zgłoś ofertę',
            };
        case 'LEGAL_UPDATE':
            return null;
        default: {
            const _exhaustive: never = kind;
            return _exhaustive;
        }
    }
};
