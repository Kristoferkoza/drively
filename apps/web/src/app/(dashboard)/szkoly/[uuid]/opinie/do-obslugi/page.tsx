import { notFound } from 'next/navigation';

import type { SearchParams } from 'nuqs/server';

import { privatePageMetadata } from '@/lib/seo/metadata';
import { toSchoolPolicy } from '@/lib/work-permissions';

import { canAccessQualityTab } from '../../_shared/lib/schoolAreaNavigation';
import { getSchoolAccessOrNotFound } from '../../lib/access';
import { PendingReviewsPanel } from '../components/PendingReviewsPanel';
import { ReviewsAreaShell } from '../components/ReviewsAreaShell';
import { ReviewsSummaryCards } from '../components/ReviewsSummaryCards';
import { getSchoolReviews } from '../lib/api';
import { loadReviewListSearchParams } from '../lib/searchParams';

export const metadata = privatePageMetadata(
    'Opinie do obsługi',
    'Reaguj na opinie kursantów, które wymagają odpowiedzi lub dalszych działań.',
);
const PendingReviewsPage = async ({
    params,
    searchParams,
}: {
    params: Promise<{ uuid: string }>;
    searchParams: Promise<SearchParams>;
}) => {
    const { uuid } = await params;
    const { limit, offset } = await loadReviewListSearchParams(searchParams);
    const access = await getSchoolAccessOrNotFound(uuid, {
        requireCapabilitiesAny: ['reviews:view'],
    });

    if (!canAccessQualityTab(access.schoolDetails, 'pending')) {
        notFound();
    }

    const reviews = await getSchoolReviews(uuid, {
        search: '',
        status: 'pending',
        rating: '',
        category: '',
        sortBy: 'date-desc',
        limit,
        offset,
    });

    return (
        <ReviewsAreaShell
            schoolUuid={uuid}
            policy={toSchoolPolicy(access.schoolDetails)}
        >
            <ReviewsSummaryCards summary={reviews.summary} />
            <PendingReviewsPanel
                reviews={reviews.items}
                totalCount={reviews.totalCount}
            />
        </ReviewsAreaShell>
    );
};

export default PendingReviewsPage;
