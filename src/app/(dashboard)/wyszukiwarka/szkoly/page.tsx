import { Car } from 'lucide-react';
import type { SearchParams } from 'nuqs/server';

import { DashboardHeader } from '@/components/DashboardHeader';

import { getLicenseCategories } from '../wybierz-kategorie/lib/api';
import { SchoolsList } from './components/SchoolsList';
import { getDrivingSchools } from './lib/api';
import { loadDrivingSchoolsSearchParams } from './lib/searchParams';

export default async function SchoolsPage({
    searchParams,
}: {
    searchParams: Promise<SearchParams>;
}) {
    const {
        kategoria,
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

    const [categories, schools] = await Promise.all([
        getLicenseCategories(),
        getDrivingSchools({
            kategoria,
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
        }),
    ]);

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
            />
        </div>
    );
}
