import type { SearchParams } from 'nuqs/server';

import { PageHero } from '@/components/marketing';
import { getCities, getSchools } from '@/components/school-search/api';
import { toSchoolSearchApiParams } from '@/components/school-search/api-params';
import { PUBLIC_SEARCH_CAPABILITIES } from '@/components/school-search/capabilities';
import { SchoolsList } from '@/components/school-search/results/SchoolsList';
import { loadSchoolSearchParams } from '@/components/school-search/search-params';

import { getPublicLicenseCategories } from '@/lib/category/api';
import { publicPageMetadata } from '@/lib/seo/metadata';

import { CityListView } from './components/CityListView';

/**
 * No `revalidate` here on purpose.
 *
 * This page reads `searchParams`, which opts it into dynamic rendering, and a
 * search whose results depend on eighteen filters was never cacheable anyway.
 * The pages that carry the indexable, stable content keep their ISR: the city
 * landing pages and the school profiles.
 */
export const metadata = publicPageMetadata({
    title: 'Szkoły jazdy w Polsce - znajdź szkołę w swoim mieście',
    description:
        'Porównaj szkoły jazdy w swoim mieście: oceny kursantów, zdawalność, ceny kursów i opinie. Wybierz szkołę i zapisz się na kurs prawa jazdy online.',
    canonical: '/szkoly-jazdy',
});

const PublicSchoolsPage = async ({
    searchParams,
}: {
    searchParams: Promise<SearchParams>;
}) => {
    const { limit, offset, ...filters } =
        await loadSchoolSearchParams(searchParams);

    const [categories, cities, schools] = await Promise.all([
        getPublicLicenseCategories(),
        // The city index is an extra for the search: its unavailability must
        // not bring down the whole page.
        getCities(PUBLIC_SEARCH_CAPABILITIES).catch(() => []),
        getSchools(
            { ...toSchoolSearchApiParams(filters), limit, offset },
            PUBLIC_SEARCH_CAPABILITIES,
        ),
    ]);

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
