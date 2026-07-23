import {
    ClipboardList,
    GraduationCap,
    LayoutDashboard,
    Tags,
} from 'lucide-react';

import type { TabOption } from '@/components/tab-nav';

import { schoolRoutes } from '@/lib/routes';
import { hasCapability } from '@/lib/work-permissions/access';
import type { SchoolPolicy } from '@/lib/work-permissions/access';

export type FinanceOfferTabValue = '' | 'cennik' | 'uslugi' | 'zamowienia';

interface FinanceOfferTabOption extends TabOption {
    value: FinanceOfferTabValue;
    href: string;
    canAccess: (policy: SchoolPolicy) => boolean;
}

export const getFinanceOfferTabOptions = (
    schoolSlug: string,
    policy: SchoolPolicy,
): TabOption[] => {
    const options: FinanceOfferTabOption[] = [
        {
            value: '',
            label: 'Przegląd',
            icon: LayoutDashboard,
            href: schoolRoutes.financeOffer.format({ schoolSlug }),
            exact: true,
            canAccess: () => true,
        },
        {
            value: 'cennik',
            label: 'Cennik kursów',
            icon: GraduationCap,
            href: schoolRoutes.pricing.format({ schoolSlug }),
            canAccess: ({ capabilities }: SchoolPolicy) =>
                hasCapability(capabilities, 'pricing:view'),
        },
        {
            value: 'uslugi',
            label: 'Usługi',
            icon: Tags,
            href: schoolRoutes.services.format({ schoolSlug }),
            canAccess: ({ capabilities }: SchoolPolicy) =>
                hasCapability(capabilities, 'pricing:view'),
        },
        {
            value: 'zamowienia',
            label: 'Zamówienia',
            icon: ClipboardList,
            href: schoolRoutes.serviceOrders.format({ schoolSlug }),
            canAccess: ({ capabilities }: SchoolPolicy) =>
                hasCapability(capabilities, 'finances:view'),
        },
    ];

    return options.filter((option) => option.canAccess(policy));
};
