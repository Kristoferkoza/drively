import type { SelectOption } from '@/components/select';

import { COURSE_VARIANT_FILTER_OPTIONS } from '@/lib/course-variants';
import { formatMoney } from '@/lib/formatters/money';

const BASE_SORT_BY_OPTIONS: SelectOption[] = [
    { label: 'Oceny', value: 'rating' },
    { label: 'Cena', value: 'price' },
    { label: 'Zdawalność', value: 'pass_rate' },
];

export const COURSE_VARIANT_OPTIONS = COURSE_VARIANT_FILTER_OPTIONS;

export const LOCATION_RADIUS_OPTIONS: SelectOption[] = [
    { label: 'do 5 km', value: '5' },
    { label: 'do 10 km', value: '10' },
    { label: 'do 25 km', value: '25' },
    { label: 'do 50 km', value: '50' },
];

export const MIN_RATING_OPTIONS: SelectOption[] = [
    { label: 'min. 4,0', value: '4' },
    { label: 'min. 4,5', value: '4.5' },
    { label: 'min. 4,8', value: '4.8' },
];

export const MIN_PASS_RATE_OPTIONS: SelectOption[] = [
    { label: 'min. 50%', value: '50' },
    { label: 'min. 60%', value: '60' },
    { label: 'min. 70%', value: '70' },
    { label: 'min. 80%', value: '80' },
];

export const MIN_PRACTICE_HOURS_OPTIONS: SelectOption[] = [
    { label: 'min. 20 godzin', value: '20' },
    { label: 'min. 30 godzin', value: '30' },
    { label: 'min. 40 godzin', value: '40' },
    { label: 'min. 50 godzin', value: '50' },
];

export const getSortByOptions = (hasLocationFilter: boolean) => [
    ...BASE_SORT_BY_OPTIONS,
    ...(hasLocationFilter ? [{ label: 'Odległość', value: 'distance' }] : []),
];

// Mirrors CourseTheoryMode on the backend. The learner picks how theory is run,
// which the school declares as structured rows on its offer, so this filter reads
// a stated fact rather than guessing from a description (L26-DISC-01).
export const THEORY_MODE_OPTIONS: SelectOption[] = [
    { label: 'Teoria zdalna', value: 'ONLINE' },
    { label: 'Teoria stacjonarna', value: 'ON_SITE' },
    { label: 'Bez teorii', value: 'NONE' },
];

export const getTheoryModeLabel = (value: string) =>
    THEORY_MODE_OPTIONS.find((option) => option.value === value)?.label ??
    value;

export const formatPriceFilter = (value: string) => {
    const price = Number(value);

    return Number.isFinite(price) ? formatMoney(price) : value;
};
