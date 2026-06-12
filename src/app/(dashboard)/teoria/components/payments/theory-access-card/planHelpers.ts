import type { PaymentPrice, PaymentProduct } from '@/lib/payments/schemas';

export const getTheoryPrices = (products: PaymentProduct[]): PaymentPrice[] =>
    products.find((product) => product.code === 'theory-access')?.prices ?? [];

export const getPremiumPrices = (products: PaymentProduct[]): PaymentPrice[] =>
    products.find((product) => product.code === 'drively-premium')?.prices ??
    [];

export const getPlanDescription = (price: PaymentPrice): string => {
    if (price.code === 'theory-14-days') {
        return 'Dobry wybór na ostatni etap przed egzaminem.';
    }
    if (price.code === 'theory-monthly') {
        return 'Najlepszy start do regularnej nauki teorii.';
    }
    if (price.code === 'theory-quarterly') {
        return 'Spokojne tempo nauki przez cały kurs.';
    }
    if (price.code === 'theory-yearly') {
        return 'Długi dostęp dla osób uczących się kilku kategorii.';
    }
    if (price.code === 'premium-monthly') {
        return 'Teoria plus dostęp do materiałów premium.';
    }
    return 'Najpełniejszy pakiet z teorią i materiałami premium.';
};
