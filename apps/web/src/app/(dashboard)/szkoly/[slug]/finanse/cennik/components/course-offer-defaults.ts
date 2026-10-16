import type { LicenseCategory } from '@/lib/category';

import {
    COURSE_OFFER_SCOPE_ITEMS,
    type CourseOffer,
    type CourseOfferFlagsFormInput,
    type CourseOfferFormInput,
    type CourseOfferVariantFormInput,
    type CourseOfferVerificationFormInput,
} from '../lib/schemas';

// One row per item in the closed set, so the form can show every question and
// the school can answer any of them. A row the school never answered is dropped
// on the way out, not stored as a "no".
const toCourseOfferScopeFormItems = (
    offer: CourseOffer,
): CourseOfferVerificationFormInput['scopeItems'] =>
    COURSE_OFFER_SCOPE_ITEMS.map((item) => {
        const answered = offer.scopeItems.find((scope) => scope.item === item);
        return {
            item,
            answered: Boolean(answered),
            isIncluded: answered?.isIncluded ?? false,
            note: answered?.note ?? '',
        };
    });

// A new variant is the first and so the default only when the offer has none yet.
export const getCourseOfferVariantFormValues = (
    schoolSlug: string,
    offer: CourseOffer,
    variant?: CourseOffer['variants'][number],
): CourseOfferVariantFormInput => ({
    schoolSlug,
    offerUuid: offer.uuid,
    uuid: variant?.uuid,
    variantType: variant?.variantType ?? 'STANDARD',
    name: variant?.name ?? '',
    description: variant?.description ?? '',
    price: variant?.price ?? '',
    theoryHours: variant?.theoryHours ?? 30,
    practiceHours: variant?.practiceHours ?? 30,
    sortOrder: variant?.sortOrder ?? offer.variants.length,
    isDefault: variant?.isDefault ?? offer.variants.length === 0,
    isActive: variant?.isActive ?? true,
    acceptsEnrollments: variant?.acceptsEnrollments ?? true,
});

// A new offer starts with no price and the regulation minimum of its category.
export const getCourseOfferDefaultFormValues = (
    schoolSlug: string,
    categories: LicenseCategory[],
    offer?: CourseOffer,
): CourseOfferFormInput => {
    const category = offer?.category ?? 'B';
    const minimums = categories.find((item) => item.code === category);
    return {
        schoolSlug,
        offerUuid: offer?.uuid,
        category,
        name: offer?.name ?? '',
        basePrice: offer?.basePrice ?? '',
        theoryHours: offer?.theoryHours ?? minimums?.minimumTheoryHours ?? '',
        practiceHours:
            offer?.practiceHours ?? minimums?.minimumPracticeHours ?? '',
        seatCapacity:
            offer?.seatCapacity == null ? '' : String(offer.seatCapacity),
        expectedUpdatedAt: offer?.updatedAt,
    };
};

export const getCourseOfferFlagsFormValues = (
    schoolSlug: string,
    offer: CourseOffer,
): CourseOfferFlagsFormInput => ({
    schoolSlug,
    offerUuid: offer.uuid,
    installmentsAvailable: offer.installmentsAvailable,
    acceptsEnrollments: offer.acceptsEnrollments,
    isActive: offer.isActive,
});

export const getCourseOfferVerificationFormValues = (
    schoolSlug: string,
    offer: CourseOffer,
): CourseOfferVerificationFormInput => ({
    schoolSlug,
    offerUuid: offer.uuid,
    priceSource: offer.priceSource,
    nextCourseStart: offer.nextCourseStart ?? '',
    scopeItems: toCourseOfferScopeFormItems(offer),
});
