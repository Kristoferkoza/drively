import 'server-only';

import { api } from '@/server';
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
    extras: input.extras,
});

export const getSchoolCourseOffers = async (
    schoolUuid: string,
): Promise<CourseOffer[]> => {
    const response = await api.get(
        schoolsApiPaths.membershipCourseOffers.format({ schoolUuid }),
    );
    if (response.status === 403 || response.status === 404) return [];
    if (!response.ok) {
        throw new Error('SCHOOL_COURSE_OFFERS_FETCH_FAILED');
    }

    const raw = await response.json();
    return courseOffersSchema.parse(raw);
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
