import { z } from 'zod';

import { fetchValidated } from '@/lib/api/client';

/**
 * The school's own course offers, as its owner reads them on a phone.
 *
 * Prices are minor units. Variants are deliberately absent: a variant is a
 * pricing decision made at a desk with the whole table in view, and the phone
 * question is the simpler one - is this offer live, and does it stand a chance in
 * the search.
 */
const scopeItemSchema = z.object({
    uuid: z.string(),
    item: z.string(),
    itemLabel: z.string(),
    isIncluded: z.boolean(),
    note: z.string().default(''),
});

const offerSchema = z.object({
    uuid: z.string(),
    name: z.string().default(''),
    category: z.string(),
    categoryName: z.string(),
    basePrice: z.number().int(),
    theoryHours: z.number().int(),
    practiceHours: z.number().int(),
    installmentsAvailable: z.boolean(),
    isActive: z.boolean(),
    acceptsEnrollments: z.boolean(),
    priceSource: z.string().default(''),
    priceSourceLabel: z.string().default(''),
    nextCourseStart: z.string().nullable(),
    verifiedAt: z.string().nullable(),
    verifiedByName: z.string().default(''),
    isVerified: z.boolean(),
    // Decided by the backend (SUPPLY-03), not re-derived here: comparability is
    // three conditions at once, and a second copy of that rule drifts.
    isComparable: z.boolean(),
    scopeItems: z.array(scopeItemSchema),
});

export type SchoolOffer = z.infer<typeof offerSchema>;

export function fetchSchoolOffers(schoolUuid: string): Promise<SchoolOffer[]> {
    return fetchValidated(
        z.array(offerSchema),
        `/api/v1/schools/memberships/${schoolUuid}/course-offers/`,
    );
}
