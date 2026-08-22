import type { QueryParams } from '@/server';

import type { SearchCity } from './schemas';

/**
 * Which city parameter to send, given what the learner picked.
 *
 * The backend has two: `citySlug` matches exactly and `city` matches with
 * `icontains`. The loose one is right for a typed name and wrong for a chosen
 * one, because "Ruda" also matches "Ruda Śląska", which is a different city and
 * a wrong answer to a question the learner answered precisely.
 *
 * The address bar keeps the readable name, so the slug is resolved here against
 * the city index rather than stored in the URL. A name the index does not carry
 * still gets the loose filter: half an answer beats none, and the city index
 * failing to load must not empty the results.
 */
export const resolveCityFilter = (
    cityName: string,
    cities: SearchCity[],
): QueryParams => {
    if (!cityName) return {};

    const match = cities.find((city) => city.city === cityName);
    return match ? { citySlug: match.citySlug } : { city: cityName };
};
