import { BRAND_NAME } from '@/lib/brand';

import { type SchoolOffer } from './api';

/**
 * Why the search will not put this offer beside another one.
 *
 * The decision is the backend's - `isComparable` arrives already made. This only
 * explains it, because "nieporównywalna" with no reason gives the owner nothing
 * to do about it. Listed in the order the gaps get filled: the school supplies
 * the price source and the scope, Drively supplies the verification last.
 */
export function missingForComparison(offer: SchoolOffer): string[] {
    if (offer.isComparable) return [];

    const missing: string[] = [];
    if (!offer.priceSource) missing.push('skąd pochodzi cena');
    if (offer.scopeItems.length === 0) missing.push('co obejmuje cena');
    if (!offer.isVerified) missing.push(`weryfikacja ${BRAND_NAME}`);
    return missing;
}

/**
 * What the offer is doing right now, in the words the search uses.
 *
 * Inactive wins over "not accepting": an offer nobody can see is not usefully
 * described as one nobody can sign up for.
 */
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
