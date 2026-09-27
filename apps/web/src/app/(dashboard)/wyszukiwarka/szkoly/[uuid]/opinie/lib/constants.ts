import type { SelectOption } from '@/components/select';

// Sorting stays: it orders the reviews, it never hides one.
export const PUBLIC_REVIEW_FILTERS_RESET = {
    szukaj: null,
    ocena: null,
    kategoria: null,
    strona: null,
};

export const publicReviewSortOptions: SelectOption[] = [
    { value: 'date-desc', label: 'Najnowsze' },
    { value: 'date-asc', label: 'Najstarsze' },
    { value: 'rating-desc', label: 'Najwyższa ocena' },
    { value: 'rating-asc', label: 'Najniższa ocena' },
];
