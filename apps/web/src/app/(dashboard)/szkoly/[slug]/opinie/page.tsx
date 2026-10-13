import type { SearchParams } from 'nuqs/server';

import { ReviewsSection } from '@/components/reviews/ReviewsSection';

import { privatePageMetadata } from '@/lib/seo/metadata';

import { getSchoolAccessOrForbidden, isSchoolAreaDenied } from '../lib/access';
import { SchoolAreaForbidden } from '../shared/components/SchoolAreaForbidden';
import { ReviewsFilters } from './components/ReviewsFilters';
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
                titleAs="h2"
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
        <>
            <ReviewsSummaryCards
                summary={reviews.summary}
                schoolSlug={slug}
                activeStatus={status}
            />
            <ReviewsSection
                reviews={reviews.items}
                totalCount={reviews.totalCount}
                summary={reviews.summary}
                filters={<ReviewsFilters summary={reviews.summary} />}
                chart={{
                    description:
                        'Wykres obejmuje wszystkie opinie szkoły: publiczne, oczekujące i ukryte.',
                    averageLabel: 'Średnia publicznych',
                }}
                empty={{
                    description:
                        'Opinie pojawią się tutaj, gdy pierwszy kursant oceni szkołę po zakończonym kursie.',
                    filteredDescription:
                        'Żadna opinia nie pasuje do wybranych filtrów. Wyczyść je, żeby zobaczyć wszystkie.',
                }}
                showStatus
                // `sortowanie` is deliberately absent: it reorders the list,
                // it never removes a row, and it always carries a value, so
                // counting it would mark every visit as filtered.
                hasActiveFilters={Boolean(
                    szukaj || status || ocena || kategoria,
                )}
            />
        </>
    );
};

export default ReviewsPage;
