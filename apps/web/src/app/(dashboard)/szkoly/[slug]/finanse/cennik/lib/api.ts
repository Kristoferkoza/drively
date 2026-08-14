import 'server-only';

import { api, query } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';

import {
    courseOfferSchema,
    courseOffersSchema,
    type CourseOffer,
    type CourseOfferFormData,
} from './schemas';
import type { CourseOfferMutationResult } from './types';

const toPayload = (input: CourseOfferFormData) => ({
    category: input.category,
    name: input.name,
    basePrice: input.basePrice,
    theoryHours: input.theoryHours,
    practiceHours: input.practiceHours,
    installmentsAvailable: input.installmentsAvailable,
    isActive: input.isActive,
    acceptsEnrollments: input.acceptsEnrollments,
    variants: input.variants,
    priceSource: input.priceSource,
    // An empty date field means "not stated", which is null on the wire - an
    // empty string would be a validation error on a DateField.
    nextCourseStart: input.nextCourseStart || null,
    // Same rule for the seat limit: an empty field means the school states no
    // capacity, which is null - never a zero, which would close the offer.
    seatCapacity: input.seatCapacity ? Number(input.seatCapacity) : null,
    // Unanswered questions are not sent at all: the backend keeps no row for
    // them, which is the only way "nobody said" stays distinct from "no".
    scopeItems: input.scopeItems
        .filter((scope) => scope.answered)
        .map(({ item, isIncluded, note }) => ({ item, isIncluded, note })),
});

export const getSchoolCourseOffers = async (
    schoolSlug: string,
): Promise<CourseOffer[]> => {
    return query(
        schoolsApiPaths.membershipCourseOffers.format({ schoolSlug }),
        courseOffersSchema,
        {
            fallback: [],
            fallbackStatuses: [401, 403, 404],
        },
    );
};

export const createCourseOfferService = async (
    input: CourseOfferFormData,
): Promise<CourseOfferMutationResult> => {
    const response = await api.post(
        schoolsApiPaths.membershipCourseOffers.format({
            schoolSlug: input.schoolSlug,
        }),
        toPayload(input),
    );
    const offer = response.ok
        ? courseOfferSchema.parse(await response.json())
        : undefined;

    return { success: response.ok, status: response.status, offer };
};

export const updateCourseOfferService = async (
    input: CourseOfferFormData & { offerUuid: string },
): Promise<CourseOfferMutationResult> => {
    const response = await api.patch(
        schoolsApiPaths.membershipCourseOffer.format({
            schoolSlug: input.schoolSlug,
            offerUuid: input.offerUuid,
        }),
        toPayload(input),
    );
    const offer = response.ok
        ? courseOfferSchema.parse(await response.json())
        : undefined;

    return { success: response.ok, status: response.status, offer };
};

export const deactivateCourseOfferService = async (
    schoolSlug: string,
    offerUuid: string,
): Promise<CourseOfferMutationResult> => {
    const response = await api.post(
        schoolsApiPaths.membershipCourseOfferDeactivate.format({
            schoolSlug,
            offerUuid,
        }),
    );
    const offer = response.ok
        ? courseOfferSchema.parse(await response.json())
        : undefined;

    return { success: response.ok, status: response.status, offer };
};
