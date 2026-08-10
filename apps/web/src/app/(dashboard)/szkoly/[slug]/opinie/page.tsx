import type { SearchParams } from 'nuqs/server';

import { privatePageMetadata } from '@/lib/seo/metadata';
import { toSchoolPolicy } from '@/lib/work-permissions';

import { getSchoolAccessOrForbidden, isSchoolAreaDenied } from '../lib/access';
import { SchoolAreaForbidden } from '../shared/components/SchoolAreaForbidden';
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
    params: Promise<{ slug: string }>;
    searchParams: Promise<SearchParams>;
}) => {
    const { slug } = await params;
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

    const { szukaj, status, ocena, kategoria, sortowanie, limit, offset } =
        await loadReviewListSearchParams(searchParams);
    const reviews = await getSchoolReviews(slug, {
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
            schoolSlug={slug}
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
