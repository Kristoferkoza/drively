import type { SearchParams } from 'nuqs/server';

import { DashboardHeader } from '@/components/DashboardHeader';

import { getPublicCities } from '@/app/(public)/szkoly-jazdy/lib/api';
import { privatePageMetadata } from '@/lib/seo/metadata';

import { getLicenseCategories } from '../wybierz-kategorie/lib/api';
import { SchoolsList } from './components/SchoolsList';
import { getDrivingSchools } from './lib/api';
import { toSchoolSearchApiParams } from './lib/school-search-api-params';
import { loadDrivingSchoolsSearchParams } from './lib/searchParams';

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
        await loadDrivingSchoolsSearchParams(searchParams);

    const [categories, cities] = await Promise.all([
        getLicenseCategories(),
        // The city map is an extra for the search - its unavailability must
        // not bring down the whole school search page.
        getPublicCities().catch(() => []),
    ]);
    const schools = filters.kategoria
        ? await getDrivingSchools({
              ...toSchoolSearchApiParams(filters),
              limit,
              offset,
          })
        : { items: [], totalCount: 0, locationWidened: false };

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
                locationWidened={schools.locationWidened}
            />
        </div>
    );
};

export default SchoolsPage;
