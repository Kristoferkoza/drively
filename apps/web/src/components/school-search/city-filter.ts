import type { QueryParams } from '@/server';

import type { SearchCity } from './schemas';

// The backend has two params: `citySlug` matches exactly, `city` matches with
// `icontains`. The loose one is right for a typed name and wrong for a chosen
// one, because a short name also matches a longer city containing it, which is
// a wrong answer to a question the learner answered precisely. The slug is
// resolved here against the index; a name the index lacks gets the loose filter.
export const resolveCityFilter = (
    cityName: string,
    cities: SearchCity[],
): QueryParams => {
    if (!cityName) return {};

    const match = cities.find((city) => city.city === cityName);
    return match ? { citySlug: match.citySlug } : { city: cityName };
};
