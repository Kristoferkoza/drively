import type { PaymentPrice, PaymentProduct } from '@/lib/payments/schemas';
import { safeGet } from '@/utils/safe-get';

export const getTheoryPrices = (products: PaymentProduct[]): PaymentPrice[] =>
    products.find((product) => product.code === 'theory-access')?.prices ?? [];

export const getPremiumPrices = (products: PaymentProduct[]): PaymentPrice[] =>
    products.find((product) => product.code === 'drively-premium')?.prices ??
    [];

interface PlanPresentation {
    description: string;
    badge: string | null;
    highlights: string[];
    /** Lower wins when a page picks the plan it opens with. */
    preselectRank?: number;
}

const THEORY = 'Pełny dostęp do teorii';
const PREMIUM_HIGHLIGHTS = [
    'Teoria i materiały Premium',
    'Jeden dostęp do kilku modułów',
];

// Keyed by the catalog's price codes (apps/backend/apps/payments/catalog.py); a
// price missing here still sells, shown with its label and amount alone.
const planPresentations: Record<string, PlanPresentation> = {
    'theory-14-days': {
        description: 'Dobry wybór na ostatni etap przed egzaminem.',
        badge: 'Szybki start',
        highlights: [THEORY, 'Dobry wybór na ostatnią powtórkę'],
    },
    'theory-monthly': {
        description: 'Najlepszy start do regularnej nauki teorii.',
        badge: 'Najpopularniejszy',
        highlights: [THEORY, 'Wygodny start regularnej nauki'],
        preselectRank: 1,
    },
    'theory-quarterly': {
        description: 'Spokojne tempo nauki przez cały kurs.',
        badge: 'Najlepszy balans',
        highlights: [THEORY, 'Spokojny zapas na cały kurs'],
        preselectRank: 3,
    },
    'theory-yearly': {
        description: 'Długi dostęp dla osób uczących się kilku kategorii.',
        badge: 'Najniższy koszt',
        highlights: [THEORY, 'Najlepszy koszt w dłuższym okresie'],
        preselectRank: 5,
    },
    'premium-monthly': {
        description: 'Teoria plus dostęp do materiałów premium.',
        badge: 'Najpopularniejszy',
        highlights: PREMIUM_HIGHLIGHTS,
        preselectRank: 2,
    },
    'premium-yearly': {
        description: 'Najpełniejszy pakiet z teorią i materiałami premium.',
        badge: 'Najniższy koszt',
        highlights: PREMIUM_HIGHLIGHTS,
        preselectRank: 4,
    },
};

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
