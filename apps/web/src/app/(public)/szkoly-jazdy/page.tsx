import type { SearchParams } from 'nuqs/server';

import { PageHero } from '@/components/marketing';
import { getCities, getSchools } from '@/components/school-search/api';
import { toSchoolSearchApiParams } from '@/components/school-search/api-params';
import { PUBLIC_SEARCH_CAPABILITIES } from '@/components/school-search/capabilities';
import { resolveCityFilter } from '@/components/school-search/city-filter';
import { SchoolsList } from '@/components/school-search/results/SchoolsList';
import { loadSchoolSearchParams } from '@/components/school-search/search-params';

import { getPublicLicenseCategories } from '@/lib/category/api';
import { publicRoutes } from '@/lib/routes';
import { publicPageMetadata } from '@/lib/seo/metadata';

import { CityListView } from './components/CityListView';

// No `revalidate` on purpose: reading `searchParams` opts this into dynamic
// rendering, and a search over eighteen filters was never cacheable. The indexable
// pages keep their ISR: the city landings and the profiles.
export const metadata = publicPageMetadata({
    title: 'Szkoły jazdy w Polsce - znajdź szkołę w swoim mieście',
    description:
        'Porównaj szkoły jazdy w swoim mieście: oceny kursantów, zdawalność, ceny kursów i opinie. Wybierz szkołę i zapisz się na kurs prawa jazdy online.',
    canonical: publicRoutes.schoolsIndex.format(),
});

const PublicSchoolsPage = async ({
    searchParams,
}: {
    searchParams: Promise<SearchParams>;
}) => {
    const { limit, offset, ...filters } =
        await loadSchoolSearchParams(searchParams);

    // The city index comes first because the search depends on it: it decides
    // whether the chosen city travels as an exact slug or as a loose name. It
    // is still an extra, so its failure must not bring down the whole page.
    const [categories, cities] = await Promise.all([
        getPublicLicenseCategories(),
        getCities().catch(() => []),
    ]);

    const schools = await getSchools(
        {
            ...toSchoolSearchApiParams(filters),
            ...resolveCityFilter(filters.miasto, cities),
            limit,
            offset,
        },
        PUBLIC_SEARCH_CAPABILITIES,
    );

    return (
        <div className="space-y-8">
            <PageHero
                bleedTop
                eyebrow="Katalog szkół jazdy"
                title="Znajdź szkołę jazdy"
                lede="Wskaż, gdzie szukasz, zawęź wynik filtrami i porównaj oferty. Bez zakładania konta."
            />

            <SchoolsList
                schools={schools.items}
                totalCount={schools.totalCount}
                categories={categories}
                cities={cities}
                capabilities={PUBLIC_SEARCH_CAPABILITIES}
                locationWidened={schools.locationWidened}
            />

            {/* Kept below the results, not instead of them: the city pages are
                where the indexable content lives, and these are the internal
                links that lead a crawler to them. */}
            {cities.length > 0 && <CityListView cities={cities} />}
        </div>
    );
};

export default PublicSchoolsPage;
