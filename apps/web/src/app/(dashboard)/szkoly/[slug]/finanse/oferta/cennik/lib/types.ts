import type { CourseOffer } from './schemas';

export interface CourseOfferMutationResult {
    success: boolean;
    status: number;
    offer?: CourseOffer;
}
