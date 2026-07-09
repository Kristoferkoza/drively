import {
    ClipboardList,
    GraduationCap,
    LayoutDashboard,
    Tags,
} from 'lucide-react';

import type { TabOption } from '@/components/tab-nav';

import { schoolRoutes } from '@/lib/routes';
import { canAccessSchoolSection } from '@/lib/work-permissions/access';
import type { WorkPermissions } from '@/lib/work-permissions/schemas';

export type FinanceOfferTabValue = '' | 'cennik' | 'uslugi' | 'zamowienia';

interface FinanceOfferTabOption extends TabOption {
    value: FinanceOfferTabValue;
    href: string;
    canAccess: (permissions: WorkPermissions) => boolean;
}

export const getFinanceOfferTabOptions = (
    schoolUuid: string,
    permissions: WorkPermissions,
): TabOption[] => {
    const options: FinanceOfferTabOption[] = [
        {
            value: '',
            label: 'Przegląd',
            icon: LayoutDashboard,
            href: schoolRoutes.financeOffer.format({ schoolUuid }),
            exact: true,
            canAccess: () => true,
        },
        {
            value: 'cennik',
            label: 'Cennik kursów',
            icon: GraduationCap,
            href: schoolRoutes.pricing.format({ schoolUuid }),
            canAccess: (userPermissions: WorkPermissions) =>
                canAccessSchoolSection(userPermissions, 'pricing'),
        },
        {
            value: 'uslugi',
            label: 'Usługi',
            icon: Tags,
            href: schoolRoutes.services.format({ schoolUuid }),
            canAccess: (userPermissions: WorkPermissions) =>
                canAccessSchoolSection(userPermissions, 'pricing'),
        },
        {
            value: 'zamowienia',
            label: 'Zamówienia',
            icon: ClipboardList,
            href: schoolRoutes.serviceOrders.format({ schoolUuid }),
            canAccess: (userPermissions: WorkPermissions) =>
                canAccessSchoolSection(userPermissions, 'finances'),
        },
    ];

    return options.filter((option) => option.canAccess(permissions));
};
