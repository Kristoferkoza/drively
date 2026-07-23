import type {
    CourseOffer,
    CourseOfferFormInput,
    CourseOfferFormVariant,
} from '../lib/schemas';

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
