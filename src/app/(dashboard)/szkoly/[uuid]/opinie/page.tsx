import { Star } from 'lucide-react';
import type { SearchParams } from 'nuqs/server';

import { DashboardHeader } from '@/components/DashboardHeader';

import { schoolRoutes } from '@/lib/routes';

import { getSchoolAccessOrNotFound } from '../lib/access';
import { ReviewsSection } from './components/ReviewsSection';
import { ReviewsSummaryCards } from './components/ReviewsSummaryCards';
import { getSchoolReviews } from './lib/api';
import { loadReviewListSearchParams } from './lib/searchParams';

export default async function ReviewsPage({
    params,
    searchParams,
}: {
    params: Promise<{ uuid: string }>;
    searchParams: Promise<SearchParams>;
}) {
    const { uuid } = await params;
    await getSchoolAccessOrNotFound(uuid, {
        requireGroupsAny: ['reviewView'],
    });

    const { szukaj, status, ocena, kategoria, sortowanie, limit, offset } =
        await loadReviewListSearchParams(searchParams);
    const reviews = await getSchoolReviews(uuid, {
        search: szukaj,
        status,
        rating: ocena,
        category: kategoria,
        sortBy: sortowanie,
        limit,
        offset,
    });

    return (
        <div className="space-y-6">
            <DashboardHeader
                title="Opinie kursantów"
                description="Analizuj opinie kursantów, ich statusy widoczności oraz rozkład ocen."
                icon={Star}
                iconColor="yellow"
                backLinkHref={schoolRoutes.dashboard.format({
                    schoolUuid: uuid,
                })}
                backLinkText="Wróć do strony głównej"
            />

            <ReviewsSummaryCards summary={reviews.summary} />
            <ReviewsSection
                reviews={reviews.items}
                totalCount={reviews.totalCount}
                summary={reviews.summary}
            />
        </div>
    );
}
