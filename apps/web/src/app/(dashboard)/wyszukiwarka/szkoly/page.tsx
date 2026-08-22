import type { SearchParams } from 'nuqs/server';

import { DashboardHeader } from '@/components/DashboardHeader';
import { getCities, getSchools } from '@/components/school-search/api';
import { toSchoolSearchApiParams } from '@/components/school-search/api-params';
import { APP_SEARCH_CAPABILITIES } from '@/components/school-search/capabilities';
import { resolveCityFilter } from '@/components/school-search/city-filter';
import { SchoolsList } from '@/components/school-search/results/SchoolsList';
import { loadSchoolSearchParams } from '@/components/school-search/search-params';

import { privatePageMetadata } from '@/lib/seo/metadata';

import { getLicenseCategories } from '../wybierz-kategorie/lib/api';

export const metadata = privatePageMetadata(
    'Wyszukiwarka szkół jazdy',
    'Porównuj szkoły jazdy, filtruj wyniki i wybierz miejsce najlepiej dopasowane do nauki.',
);
const SchoolsPage = async ({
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
        getLicenseCategories(),
        getCities(APP_SEARCH_CAPABILITIES).catch(() => []),
    ]);

    const schools = await getSchools(
        {
            ...toSchoolSearchApiParams(filters),
            ...resolveCityFilter(filters.miasto, cities),
            limit,
            offset,
        },
        APP_SEARCH_CAPABILITIES,
    );

    return (
        <div className="space-y-6">
            <DashboardHeader
                title="Szkoły jazdy"
                description="Wybierz zweryfikowany ośrodek szkolenia kierowców"
            />

            <SchoolsList
                schools={schools.items}
                totalCount={schools.totalCount}
                categories={categories}
                cities={cities}
                capabilities={APP_SEARCH_CAPABILITIES}
                locationWidened={schools.locationWidened}
            />
        </div>
    );
};

export default SchoolsPage;
