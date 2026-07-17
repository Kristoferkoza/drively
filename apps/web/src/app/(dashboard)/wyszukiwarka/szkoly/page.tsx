import { Car } from 'lucide-react';
import type { SearchParams } from 'nuqs/server';

import { DashboardHeader } from '@/components/DashboardHeader';

import { getPublicCities } from '@/app/(public)/szkoly-jazdy/lib/api';
import { privatePageMetadata } from '@/lib/seo/metadata';

import { getLicenseCategories } from '../wybierz-kategorie/lib/api';
import { SchoolsList } from './components/SchoolsList';
import { getDrivingSchools } from './lib/api';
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
    const {
        kategoria,
        trybKursu,
        nazwa,
        miasto,
        latitude,
        longitude,
        radiusKm,
        cenaOd,
        cenaDo,
        raty,
        minOcena,
        minZdawalnosc,
        minGodzinPraktyki,
        tylkoZweryfikowane,
        dostepneTeraz,
        sortowanie,
        limit,
        offset,
    } = await loadDrivingSchoolsSearchParams(searchParams);

    const [categories, cities] = await Promise.all([
        getLicenseCategories(),
        // The city map is an extra for the search - its unavailability must
        // not bring down the whole school search page.
        getPublicCities().catch(() => []),
    ]);
    const schools = kategoria
        ? await getDrivingSchools({
              kategoria,
              trybKursu,
              nazwa,
              miasto,
              latitude,
              longitude,
              radiusKm,
              cenaOd,
              cenaDo,
              raty,
              minOcena,
              minZdawalnosc,
              minGodzinPraktyki,
              tylkoZweryfikowane,
              dostepneTeraz,
              sortowanie,
              limit,
              offset,
          })
        : { items: [], totalCount: 0 };

    return (
        <div className="space-y-6">
            <DashboardHeader
                icon={Car}
                title="Szkoły jazdy"
                description="Wybierz zweryfikowany ośrodek szkolenia kierowców"
            />

            <SchoolsList
                schools={schools.items}
                totalCount={schools.totalCount}
                categories={categories}
                cities={cities}
            />
        </div>
    );
};

export default SchoolsPage;
