import type {
    CourseOffer,
    CourseOfferFormExtra,
    CourseOfferFormInput,
} from '../lib/schemas';

export const toCourseOfferFormExtra = (
    extra?: CourseOffer['extras'][number],
): CourseOfferFormExtra => ({
    uuid: extra?.uuid,
    name: extra?.name ?? '',
    description: extra?.description ?? '',
    price: extra?.price ?? 0,
    isActive: extra?.isActive ?? true,
});

export const getCourseOfferDefaultFormValues = (
    schoolUuid: string,
    offer?: CourseOffer,
): CourseOfferFormInput => ({
    schoolUuid,
    offerUuid: offer?.uuid,
    category: offer?.category ?? 'B',
    name: offer?.name ?? '',
    basePrice: offer?.basePrice ?? 0,
    theoryHours: offer?.theoryHours ?? 30,
    practiceHours: offer?.practiceHours ?? 30,
    installmentsAvailable: offer?.installmentsAvailable ?? true,
    acceptsEnrollments: offer?.acceptsEnrollments ?? true,
    isActive: offer?.isActive ?? true,
    extras: offer?.extras.length
        ? offer.extras.map(toCourseOfferFormExtra)
        : [],
});
