import 'server-only';

import { api, query } from '@/server';
import { courseOffersApiPaths } from '@/server/api-paths/course-offers';
import { readMutation } from '@/server/read-mutation';

import {
    courseOfferSchema,
    courseOffersSchema,
    type CourseOffer,
    type CourseOfferFlagsFormData,
    type CourseOfferFormData,
    type CourseOfferVariantFormData,
    type CourseOfferVerificationFormData,
} from './schemas';
import type { CourseOfferMutationResult } from './types';

const toPayload = (input: CourseOfferFormData) => ({
    category: input.category,
    name: input.name,
    basePrice: input.basePrice,
    theoryHours: input.theoryHours,
    practiceHours: input.practiceHours,
    // An empty field means the school states no capacity, which is null, never
    // a zero, which would close the offer.
    seatCapacity: input.seatCapacity ? Number(input.seatCapacity) : null,
});

const toVerificationPayload = (input: CourseOfferVerificationFormData) => ({
    priceSource: input.priceSource,
    // An empty date field means "not stated", which is null on the wire - an
    // empty string would be a validation error on a DateField.
    nextCourseStart: input.nextCourseStart || null,
    // Unanswered questions are not sent at all: the backend keeps no row for
    // them, which is the only way "nobody said" stays distinct from "no".
    scopeItems: input.scopeItems
        .filter((scope) => scope.answered)
        .map(({ item, isIncluded, note }) => ({ item, isIncluded, note })),
    expectedUpdatedAt: input.expectedUpdatedAt,
});

const toMutationResult = (
    response: Response,
): Promise<CourseOfferMutationResult> =>
    readMutation(response, {
        key: 'offer',
        parse: (raw) => courseOfferSchema.parse(raw),
        fallbackMessage: 'Nie udało się zapisać oferty kursu.',
        failureCode: 'COURSE_OFFER_SAVE_FAILED',
        refusalStatuses: [400, 403, 404, 409],
    });

// PATCH is partial on the backend: a part this call leaves out stays as it was.
const patchCourseOffer = async (
    schoolSlug: string,
    offerUuid: string,
    payload: object,
) =>
    toMutationResult(
        await api.patch(
            courseOffersApiPaths.membershipCourseOffer.format({
                schoolSlug,
                offerUuid,
            }),
            payload,
        ),
    );

export const getSchoolCourseOffers = async (
    schoolSlug: string,
): Promise<CourseOffer[]> => {
    return query(
        courseOffersApiPaths.membershipCourseOffers.format({ schoolSlug }),
        courseOffersSchema,
        {
            fallback: [],
            fallbackStatuses: [403, 404],
        },
    );
};

export const getSchoolCourseOffer = async (
    schoolSlug: string,
    offerUuid: string,
): Promise<CourseOffer | null> =>
    query(
        courseOffersApiPaths.membershipCourseOffer.format({
            schoolSlug,
            offerUuid,
        }),
        courseOfferSchema,
        { nullableStatuses: [403, 404] },
    );

// A new offer starts with one standard variant priced like the offer itself,
// as the dialog used to fill in; the offer page edits it from there.
export const createCourseOfferService = async (
    input: CourseOfferFormData,
): Promise<CourseOfferMutationResult> =>
    toMutationResult(
        await api.post(
            courseOffersApiPaths.membershipCourseOffers.format({
                schoolSlug: input.schoolSlug,
            }),
            {
                ...toPayload(input),
                variants: [
                    {
                        variantType: 'STANDARD',
                        name: 'Kurs standardowy',
                        description: '',
                        price: input.basePrice,
                        theoryHours: input.theoryHours,
                        practiceHours: input.practiceHours,
                        sortOrder: 0,
                        isDefault: true,
                        isActive: true,
                        acceptsEnrollments: true,
                    },
                ],
            },
        ),
    );

export const updateCourseOfferService = async (
    input: CourseOfferFormData & { offerUuid: string },
) =>
    patchCourseOffer(input.schoolSlug, input.offerUuid, {
        ...toPayload(input),
        expectedUpdatedAt: input.expectedUpdatedAt,
    });

export const updateCourseOfferFlagsService = async (
    input: CourseOfferFlagsFormData,
) =>
    patchCourseOffer(input.schoolSlug, input.offerUuid, {
        installmentsAvailable: input.installmentsAvailable,
        isActive: input.isActive,
        acceptsEnrollments: input.acceptsEnrollments,
    });

// One variant per request: the list endpoint deletes every variant it is not sent.
export const saveCourseOfferVariantService = async ({
    schoolSlug,
    offerUuid,
    uuid,
    ...variant
}: CourseOfferVariantFormData) =>
    toMutationResult(
        uuid
            ? await api.patch(
                  courseOffersApiPaths.membershipCourseOfferVariant.format({
                      schoolSlug,
                      offerUuid,
                      variantUuid: uuid,
                  }),
                  variant,
              )
            : await api.post(
                  courseOffersApiPaths.membershipCourseOfferVariants.format({
                      schoolSlug,
                      offerUuid,
                  }),
                  variant,
              ),
    );

export const deleteCourseOfferVariantService = async (
    schoolSlug: string,
    offerUuid: string,
    variantUuid: string,
) =>
    readMutation(
        await api.del(
            courseOffersApiPaths.membershipCourseOfferVariant.format({
                schoolSlug,
                offerUuid,
                variantUuid,
            }),
        ),
        {
            key: 'variant',
            fallbackMessage: 'Nie udało się usunąć wariantu kursu.',
            failureCode: 'COURSE_OFFER_VARIANT_DELETE_FAILED',
        },
    );

export const updateCourseOfferVerificationService = async (
    input: CourseOfferVerificationFormData,
) =>
    patchCourseOffer(
        input.schoolSlug,
        input.offerUuid,
        toVerificationPayload(input),
    );

export const deactivateCourseOfferService = async (
    schoolSlug: string,
    offerUuid: string,
): Promise<CourseOfferMutationResult> => {
    return toMutationResult(
        await api.post(
            courseOffersApiPaths.membershipCourseOfferDeactivate.format({
                schoolSlug,
                offerUuid,
            }),
        ),
    );
};
