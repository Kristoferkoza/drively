import { Star } from 'lucide-react';
import type { SearchParams } from 'nuqs/server';

import { DashboardHeader } from '@/components/DashboardHeader';
import { EmptyState, EmptyStateAction } from '@/components/EmptyState';

import { searchRoutes } from '@/lib/routes';
import { privatePageMetadata } from '@/lib/seo/metadata';

import { getPublicSchoolReviews, getSchoolDetails } from '../lib/api';
import { PublicReviewsSection } from './components/PublicReviewsSection';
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
    const [{ uuid }, { szukaj, ocena, kategoria, sortowanie, limit, offset }] =
        await Promise.all([
            params,
            loadPublicReviewListSearchParams(searchParams),
        ]);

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
                icon={Star}
                iconColor="yellow"
                title={`Opinie kursantów: ${school.name}`}
                description="Przeglądaj publiczne opinie, filtruj po ocenie i kategorii prawa jazdy."
                backLinkHref={searchRoutes.school.format({ schoolUuid: uuid })}
                backLinkText="Wróć do profilu szkoły"
            />

            <PublicReviewsSection
                reviews={reviews.items}
                totalCount={reviews.totalCount}
                summary={reviews.summary}
            />
        </div>
    );
};

export default PublicSchoolReviewsPage;
