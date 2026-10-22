import type { SearchParams } from 'nuqs/server';

import { DashboardHeader } from '@/components/DashboardHeader';
import { EmptyState, EmptyStateAction } from '@/components/EmptyState';
import { ReviewsSection } from '@/components/reviews/ReviewsSection';
import { REVIEW_FILTER_KEYS } from '@/components/reviews/searchParams';
import {
    getPublicSchoolReviews,
    getSchoolDetails,
} from '@/components/school-profile/api';

import { searchRoutes } from '@/lib/routes';
import { privatePageMetadata } from '@/lib/seo/metadata';
import { safeGet } from '@/utils/safe-get';

import { PublicReviewsFilters } from './components/PublicReviewsFilters';
import { loadPublicReviewListSearchParams } from './lib/searchParams';

export const metadata = privatePageMetadata(
    'Opinie o szkole',
    'Przeczytaj opinie kursantów i oceń jakość wybranej szkoły jazdy.',
);
interface PublicSchoolReviewsPageProps {
    params: Promise<{ uuid: string }>;
    searchParams: Promise<SearchParams>;
}

const PublicSchoolReviewsPage = async ({
    params,
    searchParams,
}: PublicSchoolReviewsPageProps) => {
    const [{ uuid }, query] = await Promise.all([
        params,
        loadPublicReviewListSearchParams(searchParams),
    ]);
    const { szukaj, ocena, kategoria, sortowanie, limit, offset } = query;

    const [school, reviews] = await Promise.all([
        getSchoolDetails(uuid),
        getPublicSchoolReviews(uuid, {
            search: szukaj,
            rating: ocena,
            category: kategoria,
            sortBy: sortowanie,
            limit,
            offset,
        }),
    ]);

    if (!school || !reviews) {
        return (
            <EmptyState
                title="Nie znaleźliśmy opinii tej szkoły"
                action={
                    <EmptyStateAction
                        href={searchRoutes.school.format({ schoolUuid: uuid })}
                    >
                        Wróć do szczegółów szkoły
                    </EmptyStateAction>
                }
            />
        );
    }

    return (
        <div className="space-y-6">
            <DashboardHeader
                title={`Opinie kursantów: ${school.name}`}
                description="Przeglądaj publiczne opinie, filtruj po ocenie i kategorii prawa jazdy."
                backLinkHref={searchRoutes.school.format({ schoolUuid: uuid })}
                backLinkText="Wróć do profilu szkoły"
            />

            <ReviewsSection
                reviews={reviews.items}
                totalCount={reviews.totalCount}
                summary={reviews.summary}
                filters={<PublicReviewsFilters summary={reviews.summary} />}
                chart={{
                    description:
                        'Kliknij ocenę, aby przefiltrować publiczne opinie.',
                    averageLabel: 'Średnia',
                }}
                empty={{
                    description:
                        'Opinie wystawiają kursanci po zakończeniu kursu w tej szkole. Ta szkoła nie ma jeszcze żadnej opublikowanej.',
                    filteredDescription:
                        'Żadna opinia nie pasuje do wybranych filtrów.',
                }}
                offerFilterReset
                hasActiveFilters={REVIEW_FILTER_KEYS.some((key) =>
                    Boolean(safeGet(query, key)),
                )}
            />
        </div>
    );
};

export default PublicSchoolReviewsPage;
