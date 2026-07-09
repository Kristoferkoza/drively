import type { SearchParams } from 'nuqs/server';

import { EmptyState, EmptyStateAction } from '@/components/EmptyState';

import { searchRoutes } from '@/lib/routes';
import { privatePageMetadata } from '@/lib/seo/metadata';

import { SchoolDetails } from './components/SchoolDetails';
import { getSchoolDetails } from './lib/api';
import { loadSchoolDetailsSearchParams } from './lib/searchParams';

export const metadata = privatePageMetadata(
    'Szczegóły szkoły jazdy',
    'Poznaj ofertę, instruktorów, opinie i dane kontaktowe wybranej szkoły jazdy.',
);
interface SchoolDetailsPageProps {
    params: Promise<{ uuid: string }>;
    searchParams: Promise<SearchParams>;
}

const SchoolDetailsPage = async ({
    params,
    searchParams,
}: SchoolDetailsPageProps) => {
    const [{ uuid }, { kategoria: category, trybKursu: courseMode }] =
        await Promise.all([
            params,
            loadSchoolDetailsSearchParams(searchParams),
        ]);

    const schoolDetails = await getSchoolDetails(uuid);
    if (!schoolDetails)
        return (
            <EmptyState
                title="Nie znaleźliśmy szukanej szkoły"
                action={
                    <EmptyStateAction href={searchRoutes.schools.format()}>
                        Wróć do wyszukiwarki
                    </EmptyStateAction>
                }
            />
        );

    return (
        <SchoolDetails
            school={schoolDetails}
            selectedCategory={category}
            selectedCourseMode={courseMode}
        />
    );
};

export default SchoolDetailsPage;
