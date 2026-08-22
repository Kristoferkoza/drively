import type { SearchParams } from 'nuqs/server';

import { EmptyState, EmptyStateAction } from '@/components/EmptyState';
import { SchoolDetails } from '@/components/school-profile/SchoolDetails';
import { getSchoolDetails } from '@/components/school-profile/api';
import { APP_SEARCH_CAPABILITIES } from '@/components/school-search/capabilities';

import { searchRoutes } from '@/lib/routes';
import { privatePageMetadata } from '@/lib/seo/metadata';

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
            capabilities={APP_SEARCH_CAPABILITIES}
            selectedCategory={category}
            selectedCourseMode={courseMode}
        />
    );
};

export default SchoolDetailsPage;
