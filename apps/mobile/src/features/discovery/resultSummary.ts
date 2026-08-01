import { formatAmount } from '@/features/payments/presentation';
import { formatDate } from '@/lib/date';

import type { SearchResult } from './api';

/**
 * What one search result says on a phone (L26-DISC-04).
 *
 * Same honesty rule as the web comparison (L26-DISC-03): a number nobody can
 * vouch for is not shown as a number. A card has room for three facts, so the
 * ones that survive are the price, whether anyone has rated the school, and
 * whether it can actually take a learner.
 */

// Below this a percentage computed from a handful of attempts is noise, so the
// card says nothing rather than something misleading. Same threshold as web.

export type ResultSummary = {
    location: string;
    price: string;
    /** Null when nobody has rated the school; an average of nothing is not one. */
    rating: string | null;
    availability: string;
    passRate: string | null;
};

export function describeResult(school: SearchResult): ResultSummary {
    return {
        location: describeLocation(school),
        price: describePrice(school),
        rating: describeRating(school),
        availability: describeAvailability(school),
        passRate: describePassRate(school),
    };
}

function describeLocation(school: SearchResult): string {
    const distance =
        school.distanceKm === null ? null : `${school.distanceKm} km`;
    return distance ? `${school.city} · ${distance}` : school.city;
}

function describePrice(school: SearchResult): string {
    // Only offers whose price has a stated source count as a price. The rest
    // would put an unverifiable number next to a verified one.
    const prices = school.courses
        .filter((course) => course.priceSource)
        .map((course) => course.basePrice);

    if (prices.length === 0) return 'Cena do potwierdzenia';
    return `od ${formatAmount(Math.min(...prices), 'PLN')}`;
}

function describeRating(school: SearchResult): string | null {
    if (school.reviewCount === 0) return null;
    return `${school.rating.toFixed(1)} (${school.reviewCount})`;
}

function describePassRate(school: SearchResult): string | null {
    // The threshold lives on the backend now and it sends nothing at all below
    // it, so there is no number here to withhold (L26-SEC-12).
    if (school.passRate === null) return null;
    return `${school.passRate}% zdawalności`;
}

function describeAvailability(school: SearchResult): string {
    const nearest = school.nearestAvailability;
    if (!nearest) return 'Terminy do uzgodnienia ze szkołą';
    return `Wolny termin: ${formatDate(nearest.date)}, ${nearest.startsAt}`;
}
