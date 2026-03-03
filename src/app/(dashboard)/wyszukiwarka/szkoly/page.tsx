import { Car } from 'lucide-react';
import type { SearchParams } from 'nuqs/server';

import { DashboardHeader } from '@/components/DashboardHeader';

import { SchoolsList } from './components/SchoolsList';
import { exampleSchools } from './lib/mock';

export default async function SchoolsPage(
    {
        // searchParams,
    }: {
        searchParams: Promise<SearchParams>;
    },
) {
    const dateOfBirth = new Date('2005-01-01'); // TODO: get real user age
    return (
        <div className="space-y-6">
            <DashboardHeader
                icon={Car}
                title="Szkoły jazdy"
                description="Wybierz szkołę, która najlepiej odpowiada Twoim oczekiwaniom"
            />

            <SchoolsList
                schools={exampleSchools.items}
                totalCount={exampleSchools.totalCount}
                dateOfBirth={dateOfBirth}
            />
        </div>
    );
}
