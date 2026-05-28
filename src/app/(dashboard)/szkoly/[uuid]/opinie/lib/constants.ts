import type { SelectOption } from '@/components/select';

export const reviewStatusOptions = [
    { value: 'public', label: 'Publiczne' },
    { value: 'hidden', label: 'Ukryte' },
    { value: 'pending', label: 'Oczekujące' },
] satisfies SelectOption[];

export const reviewRatingOptions = [5, 4, 3, 2, 1].map((rating) => ({
    value: String(rating),
    label: `${rating} ${rating === 1 ? 'gwiazdka' : 'gwiazdek'}`,
})) satisfies SelectOption[];

export const reviewSortOptions = [
    { value: 'date-desc', label: 'Najnowsze' },
    { value: 'date-asc', label: 'Najstarsze' },
    { value: 'rating-desc', label: 'Najwyższa ocena' },
    { value: 'rating-asc', label: 'Najniższa ocena' },
] satisfies SelectOption[];
