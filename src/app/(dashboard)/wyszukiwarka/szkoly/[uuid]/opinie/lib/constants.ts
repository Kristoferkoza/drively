import type { SelectOption } from '@/components/select';

export const publicReviewRatingOptions: SelectOption[] = [
    { value: '5', label: '5 gwiazdek' },
    { value: '4', label: '4 gwiazdki' },
    { value: '3', label: '3 gwiazdki' },
    { value: '2', label: '2 gwiazdki' },
    { value: '1', label: '1 gwiazdka' },
];

export const publicReviewSortOptions: SelectOption[] = [
    { value: 'date-desc', label: 'Najnowsze' },
    { value: 'date-asc', label: 'Najstarsze' },
    { value: 'rating-desc', label: 'Najwyższa ocena' },
    { value: 'rating-asc', label: 'Najniższa ocena' },
];
