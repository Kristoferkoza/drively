import { parseAsString } from 'nuqs/server';

import { reviewListParsers } from '@/components/reviews/searchParams';

import { createPaginationLoader } from '@/lib/pagination';

export const loadReviewListSearchParams = createPaginationLoader({
    ...reviewListParsers,
    status: parseAsString.withDefault(''),
});
