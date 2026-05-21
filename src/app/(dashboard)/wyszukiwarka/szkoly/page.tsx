import { Car } from 'lucide-react';
import type { SearchParams } from 'nuqs/server';

import { DashboardHeader } from '@/components/DashboardHeader';

import { getLicenseCategories } from '../wybierz-kategorie/lib/api';
import { SchoolsList } from './components/SchoolsList';
import { getDrivingSchools } from './lib/api';

const firstParam = (value: string | string[] | undefined): string | undefined => {
    if (Array.isArray(value)) return value[0];
    return value;
};

export default async function SchoolsPage({
    searchParams,
}: {
    searchParams: Promise<SearchParams>;
}) {
    const { kategoria, nazwa, miasto, sortowanie } = await searchParams;
    const [categories, schools] = await Promise.all([
        getLicenseCategories(),
        getDrivingSchools({
            kategoria: firstParam(kategoria),
            nazwa: firstParam(nazwa),
            miasto: firstParam(miasto),
            sortowanie: firstParam(sortowanie) || 'rating',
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
