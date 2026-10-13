import { apiPath } from '@/lib/routes/path';

// A school's price list: its offers and, one at a time, their variants.
export const courseOffersApiPaths = {
    membershipCourseOffers: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/course-offers/',
    ),
    membershipCourseOffer: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/course-offers/{offerUuid}/',
    ),
    membershipCourseOfferDeactivate: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/course-offers/{offerUuid}/deactivate/',
    ),
    membershipCourseOfferVariants: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/course-offers/{offerUuid}/variants/',
    ),
    membershipCourseOfferVariant: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/course-offers/{offerUuid}/variants/{variantUuid}/',
    ),
};
