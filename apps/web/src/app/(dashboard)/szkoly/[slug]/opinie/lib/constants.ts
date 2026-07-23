import type { SelectOption } from '@/components/select';

import {
    getReviewStatusFilterLabel,
    type ReviewStatus,
} from '@/lib/status/reviews';

const reviewStatusFilters: { value: string; status: ReviewStatus }[] = [
    { value: 'public', status: 'PUBLIC' },
    { value: 'hidden', status: 'HIDDEN' },
    { value: 'pending', status: 'PENDING' },
];

export const reviewStatusOptions = reviewStatusFilters.map(
    ({ value, status }) => ({
        value,
        label: getReviewStatusFilterLabel(status),
    }),
) satisfies SelectOption[];

export const reviewSortOptions = [
    { value: 'date-desc', label: 'Najnowsze' },
    { value: 'date-asc', label: 'Najstarsze' },
    { value: 'rating-desc', label: 'Najwyższa ocena' },
    { value: 'rating-asc', label: 'Najniższa ocena' },
] satisfies SelectOption[];
