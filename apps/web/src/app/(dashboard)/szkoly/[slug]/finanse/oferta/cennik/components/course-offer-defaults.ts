import {
    COURSE_OFFER_SCOPE_ITEMS,
    type CourseOffer,
    type CourseOfferFormInput,
    type CourseOfferFormVariant,
} from '../lib/schemas';

// One row per item in the closed set, so the form can show every question and
// the school can answer any of them. A row the school never answered is dropped
// on the way out, not stored as a "no".
const toCourseOfferScopeFormItems = (
    offer?: CourseOffer,
): CourseOfferFormInput['scopeItems'] =>
    COURSE_OFFER_SCOPE_ITEMS.map((item) => {
        const answered = offer?.scopeItems.find((scope) => scope.item === item);
        return {
            item,
            answered: Boolean(answered),
            isIncluded: answered?.isIncluded ?? false,
            note: answered?.note ?? '',
        };
    });

export const toCourseOfferFormVariant = (
    variant?: CourseOffer['variants'][number],
): CourseOfferFormVariant => ({
    uuid: variant?.uuid,
    variantType: variant?.variantType ?? 'STANDARD',
    name: variant?.name ?? 'Kurs standardowy',
    description: variant?.description ?? '',
    price: variant?.price ?? 0,
    theoryHours: variant?.theoryHours ?? 30,
    practiceHours: variant?.practiceHours ?? 30,
    sortOrder: variant?.sortOrder ?? 0,
    isDefault: variant?.isDefault ?? true,
    isActive: variant?.isActive ?? true,
    acceptsEnrollments: variant?.acceptsEnrollments ?? true,
});

export const getCourseOfferDefaultFormValues = (
    schoolSlug: string,
    offer?: CourseOffer,
): CourseOfferFormInput => ({
    schoolSlug,
    offerUuid: offer?.uuid,
    category: offer?.category ?? 'B',
    name: offer?.name ?? '',
    basePrice: offer?.basePrice ?? 0,
    theoryHours: offer?.theoryHours ?? 30,
    practiceHours: offer?.practiceHours ?? 30,
    installmentsAvailable: offer?.installmentsAvailable ?? true,
    acceptsEnrollments: offer?.acceptsEnrollments ?? true,
    isActive: offer?.isActive ?? true,
    priceSource: offer?.priceSource ?? '',
    nextCourseStart: offer?.nextCourseStart ?? '',
    seatCapacity: offer?.seatCapacity == null ? '' : String(offer.seatCapacity),
    scopeItems: toCourseOfferScopeFormItems(offer),
    variants: offer?.variants.length
        ? offer.variants.map(toCourseOfferFormVariant)
        : [
              {
                  ...toCourseOfferFormVariant(),
                  price: offer?.basePrice ?? 0,
                  theoryHours: offer?.theoryHours ?? 30,
                  practiceHours: offer?.practiceHours ?? 30,
              },
          ],
});
