import { Star } from 'lucide-react';
import type { SearchParams } from 'nuqs/server';

import { DashboardHeader } from '@/components/DashboardHeader';

import { getSchoolAccessOrNotFound } from '../lib/access';
import { PassRateSummaryCards } from './components/PassRateSummaryCards';
import { PracticalExamAttemptsSection } from './components/PracticalExamAttemptsSection';
import { ReviewsSection } from './components/ReviewsSection';
import { ReviewsSummaryCards } from './components/ReviewsSummaryCards';
import { getSchoolPracticalExamAttempts, getSchoolReviews } from './lib/api';
import { loadReviewListSearchParams } from './lib/searchParams';

export default async function ReviewsPage({
    params,
    searchParams,
}: {
    params: Promise<{ uuid: string }>;
    searchParams: Promise<SearchParams>;
}) {
    const { uuid } = await params;
    const { szukaj, status, ocena, kategoria, sortowanie, limit, offset } =
        await loadReviewListSearchParams(searchParams);
    await getSchoolAccessOrNotFound(uuid, {
        requireGroupsAny: ['reviewView'],
    });
    const [reviews, practicalExamAttempts] = await Promise.all([
        getSchoolReviews(uuid, {
            search: szukaj,
            status,
            rating: ocena,
            category: kategoria,
            sortBy: sortowanie,
            limit,
            offset,
        }),
        getSchoolPracticalExamAttempts(uuid),
    ]);

    return (
        <div className="space-y-6">
            <DashboardHeader
                title="Opinie i zdawalność"
                description="Analizuj opinie kursantów oraz realną zdawalność z praktycznych egzaminów WORD."
                icon={Star}
                iconColor="yellow"
                backLinkHref={`/szkoly/${uuid}`}
                backLinkText="Wróć do strony głównej"
            />

            <PassRateSummaryCards summary={practicalExamAttempts.summary} />
            <ReviewsSummaryCards summary={reviews.summary} />
            <PracticalExamAttemptsSection
                attempts={practicalExamAttempts.items}
                summary={practicalExamAttempts.summary}
            />

            <ReviewsSection
                reviews={reviews.items}
                totalCount={reviews.totalCount}
                summary={reviews.summary}
            />
        </div>
    );
}
