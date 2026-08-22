import type { SearchParams } from 'nuqs/server';

import { DashboardHeader } from '@/components/DashboardHeader';
import { getSchools } from '@/components/school-search/api';
import { toSchoolSearchApiParams } from '@/components/school-search/api-params';
import { APP_SEARCH_CAPABILITIES } from '@/components/school-search/capabilities';
import { SchoolsList } from '@/components/school-search/results/SchoolsList';
import { loadSchoolSearchParams } from '@/components/school-search/search-params';

import { getPublicCities } from '@/app/(public)/szkoly-jazdy/lib/api';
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

    const [categories, cities] = await Promise.all([
        getLicenseCategories(),
        // The city map is an extra for the search - its unavailability must
        // not bring down the whole school search page.
        getPublicCities().catch(() => []),
    ]);
    const schools = await getSchools(
        { ...toSchoolSearchApiParams(filters), limit, offset },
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
