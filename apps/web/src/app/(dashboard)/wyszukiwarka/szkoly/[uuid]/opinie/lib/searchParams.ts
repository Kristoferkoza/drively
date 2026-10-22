import { reviewListParsers } from '@/components/reviews/searchParams';

import { createPaginationLoader } from '@/lib/pagination';

export const loadPublicReviewListSearchParams =
    createPaginationLoader(reviewListParsers);
