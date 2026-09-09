import { isModuleEnabled } from '@/lib/feature-flags';

import { routePath } from './path';
import { theoryRoutes } from './theory';

export const paymentPricingSectionIds = {
    theory: 'teoria',
    premium: 'premium',
} as const;

export type PaymentPricingSection = keyof typeof paymentPricingSectionIds;

export const paymentRoutes = {
    checkoutResult: routePath('/platnosci/{sessionUuid}'),
    pricing: routePath('/platnosci/cennik'),
    complaintAdmin: routePath('/platnosci/reklamacje'),
    operationsAdmin: routePath('/platnosci/operacje'),
    account: routePath('/profil/platnosci'),
} as const;

const getPaymentPricingSectionId = (section: PaymentPricingSection): string => {
    if (section === 'theory') return paymentPricingSectionIds.theory;

    return paymentPricingSectionIds.premium;
};

export const getPaymentPricingPath = (
    section?: PaymentPricingSection,
): string => {
    const pathname = paymentRoutes.pricing.format();

    if (!section) return pathname;

    return `${pathname}#${getPaymentPricingSectionId(section)}`;
};

// Where "unlock the full theory" leads. The price list is behind the
// marketplace flag (SCOPE-02), and without it the learner reaches the module
// itself: in the pilot the school opens the access, nobody buys it.
export const getTheoryUnlockPath = (): string =>
    isModuleEnabled('marketplace')
        ? getPaymentPricingPath('theory')
        : theoryRoutes.dashboard.format();
