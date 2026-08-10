import type { SearchParams } from 'nuqs/server';

import { privatePageMetadata } from '@/lib/seo/metadata';
import { toSchoolPolicy } from '@/lib/work-permissions';

import {
    getSchoolAccessOrForbidden,
    isSchoolAreaDenied,
} from '../../lib/access';
import { SchoolAreaForbidden } from '../../shared/components/SchoolAreaForbidden';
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
    params: Promise<{ slug: string }>;
    searchParams: Promise<SearchParams>;
}) => {
    const { slug } = await params;
    const { limit, offset } = await loadReviewListSearchParams(searchParams);
    const access = await getSchoolAccessOrForbidden(slug, {
        requireCapabilitiesAny: ['reviews:view'],
    });
    if (isSchoolAreaDenied(access)) {
        return (
            <SchoolAreaForbidden
                schoolSlug={slug}
                denied={access.requirement}
            />
        );
    }

    const reviews = await getSchoolReviews(slug, {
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
            schoolSlug={slug}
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
