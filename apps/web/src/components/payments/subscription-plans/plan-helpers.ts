import type { PaymentPrice, PaymentProduct } from '@/lib/payments/schemas';
import { safeGet } from '@/utils/safe-get';

export const getTheoryPrices = (products: PaymentProduct[]): PaymentPrice[] =>
    products.find((product) => product.code === 'theory-access')?.prices ?? [];

export const getPremiumPrices = (products: PaymentProduct[]): PaymentPrice[] =>
    products.find((product) => product.code === 'drively-premium')?.prices ??
    [];

interface PlanPresentation {
    highlight: string;
    /** Lower wins when a page picks the plan it opens with. */
    preselectRank?: number;
}

const THEORY = 'Pełny dostęp do teorii';
const PREMIUM = 'Teoria i materiały Premium';

// Keyed by the catalog's price codes (apps/backend/apps/payments/catalog.py); a
// price missing here still sells, shown with its label and amount alone.
const planPresentations: Record<string, PlanPresentation> = {
    'theory-14-days': { highlight: THEORY },
    'theory-monthly': { highlight: THEORY, preselectRank: 1 },
    'theory-quarterly': { highlight: THEORY, preselectRank: 3 },
    'theory-yearly': { highlight: THEORY, preselectRank: 5 },
    'premium-monthly': { highlight: PREMIUM, preselectRank: 2 },
    'premium-yearly': { highlight: PREMIUM, preselectRank: 4 },
};

// Every catalog duration is at least 14 days, so the plural form never changes.
export const getPlanDescription = (price: PaymentPrice): string | null =>
    price.durationDays
        ? `Dostęp do teorii na ${price.durationDays} dni.`
        : null;

export const getPlanPresentation = (
    price: PaymentPrice,
): PlanPresentation | null => safeGet(planPresentations, price.code);

export const getDefaultPriceCode = (prices: PaymentPrice[]): string => {
    const rank = (price: PaymentPrice) =>
        getPlanPresentation(price)?.preselectRank ?? Infinity;
    const preselected = prices.reduce<PaymentPrice | undefined>(
        (best, price) => (!best || rank(price) < rank(best) ? price : best),
        undefined,
    );

    return preselected?.code ?? '';
};
