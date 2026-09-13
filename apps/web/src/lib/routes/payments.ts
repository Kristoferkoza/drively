import { routePath } from './path';

export const paymentPricingSectionIds = {
    theory: 'teoria',
    premium: 'premium',
} as const;

export type PaymentPricingSection = keyof typeof paymentPricingSectionIds;

export const paymentRoutes = {
    root: routePath('/platnosci'),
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
