import type { SearchParams } from 'nuqs/server';

import { EmptyState } from '@/components/EmptyState';

import { searchRoutes } from '@/lib/routes';

import { SchoolDetails } from './components/SchoolDetails';
import { getSchoolDetails } from './lib/api';
import { loadSchoolDetailsSearchParams } from './lib/search-params';

interface SchoolDetailsPageProps {
    params: Promise<{ uuid: string }>;
    searchParams: Promise<SearchParams>;
}

export default async function SchoolDetailsPage({
    params,
    searchParams,
}: SchoolDetailsPageProps) {
    const [{ uuid }, { kategoria: category }] = await Promise.all([
        params,
        loadSchoolDetailsSearchParams(searchParams),
    ]);

    const schoolDetails = await getSchoolDetails(uuid);
    if (!schoolDetails)
        return (
            <EmptyState
                title="Nie znaleźliśmy szukanej szkoły"
                buttonText="Wróć do wyszukiwarki"
                buttonHref={searchRoutes.schools.format()}
            />
        );

    return <SchoolDetails school={schoolDetails} selectedCategory={category} />;
}
