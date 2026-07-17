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
 * Secondary actions in the list header (collapsed into the "Więcej" menu on
 * mobile, visible as buttons on desktop). Order = render order.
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
 * Primary action in the list header (submission), always visible next to the
 * menu on mobile. LEGAL_UPDATE has no submission.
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
