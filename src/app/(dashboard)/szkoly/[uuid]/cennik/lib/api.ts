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
    extras: input.extras,
});

export const getSchoolCourseOffers = async (
    schoolUuid: string,
): Promise<CourseOffer[]> => {
    return query(
        schoolsApiPaths.membershipCourseOffers.format({ schoolUuid }),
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
            schoolUuid: input.schoolUuid,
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
            schoolUuid: input.schoolUuid,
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
    schoolUuid: string,
    offerUuid: string,
): Promise<CourseOfferMutationResult> => {
    const response = await api.post(
        schoolsApiPaths.membershipCourseOfferDeactivate.format({
            schoolUuid,
            offerUuid,
        }),
    );
    const offer = response.ok
        ? courseOfferSchema.parse(await response.json())
        : undefined;

    return { success: response.ok, status: response.status, offer };
};
