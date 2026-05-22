import 'server-only';

import { api } from '@/server';

import {
    courseOfferSchema,
    courseOffersSchema,
    type CourseOffer,
    type CourseOfferFormInput,
} from './schemas';

interface CourseOfferServiceResult {
    success: boolean;
    status: number;
    offer?: CourseOffer;
}

const getOffersPath = (schoolUuid: string) =>
    `/api/v1/schools/memberships/${schoolUuid}/course-offers/`;

const getOfferPath = (schoolUuid: string, offerUuid: string) =>
    `${getOffersPath(schoolUuid)}${offerUuid}/`;

const toPayload = (input: CourseOfferFormInput) => ({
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
    const response = await api.get(getOffersPath(schoolUuid));
    if (response.status === 403 || response.status === 404) return [];
    if (!response.ok) {
        throw new Error('SCHOOL_COURSE_OFFERS_FETCH_FAILED');
    }

    const raw = await response.json();
    return courseOffersSchema.parse(raw);
};

export const createCourseOfferService = async (
    input: CourseOfferFormInput,
): Promise<CourseOfferServiceResult> => {
    const response = await api.post(getOffersPath(input.schoolUuid), toPayload(input));
    const offer = response.ok
        ? courseOfferSchema.parse(await response.json())
        : undefined;

    return { success: response.ok, status: response.status, offer };
};

export const updateCourseOfferService = async (
    input: CourseOfferFormInput & { offerUuid: string },
): Promise<CourseOfferServiceResult> => {
    const response = await api.patch(
        getOfferPath(input.schoolUuid, input.offerUuid),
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
): Promise<CourseOfferServiceResult> => {
    const response = await api.post(
        `${getOfferPath(schoolUuid, offerUuid)}deactivate/`,
    );
    const offer = response.ok
        ? courseOfferSchema.parse(await response.json())
        : undefined;

    return { success: response.ok, status: response.status, offer };
};
