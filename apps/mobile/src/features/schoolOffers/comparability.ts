import { BRAND_NAME } from '@/lib/brand';

import { type SchoolOffer } from './api';

// The decision is the backend's, `isComparable` arrives already made; this only
// explains it, because a verdict with no reason gives the owner nothing to act
// on. Listed in the order the gaps get filled: the school supplies the price
// source and the scope, Drively supplies the verification last.
export function missingForComparison(offer: SchoolOffer): string[] {
    if (offer.isComparable) return [];

    const missing: string[] = [];
    if (!offer.priceSource) missing.push('skąd pochodzi cena');
    if (offer.scopeItems.length === 0) missing.push('co obejmuje cena');
    if (!offer.isVerified) missing.push(`weryfikacja ${BRAND_NAME}`);
    return missing;
}

// Inactive wins over "not accepting": an offer nobody can see is not usefully
// described as one nobody can sign up for.
export function offerAvailability(offer: SchoolOffer): {
    label: string;
    variant: 'success' | 'warning' | 'secondary';
} {
    if (!offer.isActive) return { label: 'Nieaktywna', variant: 'secondary' };
    if (!offer.acceptsEnrollments) {
        return { label: 'Bez zapisów', variant: 'warning' };
    }
    return { label: 'Aktywna', variant: 'success' };
}
