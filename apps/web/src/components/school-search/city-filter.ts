import type { QueryParams } from '@/server';

import type { SearchCity } from './schemas';

// `citySlug` matches exactly, `city` with `icontains`. The loose one is wrong
// for a chosen name, because a short name also matches a longer city containing
// it; a name the index lacks falls back to it anyway.
export const resolveCityFilter = (
    cityName: string,
    cities: SearchCity[],
): QueryParams => {
    if (!cityName) return {};

    const match = cities.find((city) => city.city === cityName);
    return match ? { citySlug: match.citySlug } : { city: cityName };
};
