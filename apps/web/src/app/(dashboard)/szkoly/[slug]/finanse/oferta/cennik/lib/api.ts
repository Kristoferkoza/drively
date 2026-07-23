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
