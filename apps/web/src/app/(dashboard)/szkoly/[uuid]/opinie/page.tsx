import type { SearchParams } from 'nuqs/server';

import { privatePageMetadata } from '@/lib/seo/metadata';
import { toSchoolPolicy } from '@/lib/work-permissions';

import { getSchoolAccessOrNotFound } from '../lib/access';
import { ReviewsAreaShell } from './components/ReviewsAreaShell';
import { ReviewsSection } from './components/ReviewsSection';
import { ReviewsSummaryCards } from './components/ReviewsSummaryCards';
import { getSchoolReviews } from './lib/api';
import { loadReviewListSearchParams } from './lib/searchParams';

export const metadata = privatePageMetadata(
    'Opinie szkoły',
    'Przeglądaj opinie kursantów i dbaj o jakość doświadczenia w szkole jazdy.',
);
const ReviewsPage = async ({
    params,
    searchParams,
}: {
    params: Promise<{ uuid: string }>;
    searchParams: Promise<SearchParams>;
}) => {
    const { uuid } = await params;
    const access = await getSchoolAccessOrNotFound(uuid, {
        requireCapabilitiesAny: ['reviews:view'],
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
        <ReviewsAreaShell
            schoolUuid={uuid}
            policy={toSchoolPolicy(access.schoolDetails)}
        >
            <ReviewsSummaryCards summary={reviews.summary} />
            <ReviewsSection
                reviews={reviews.items}
                totalCount={reviews.totalCount}
                summary={reviews.summary}
            />
        </ReviewsAreaShell>
    );
};

export default ReviewsPage;
