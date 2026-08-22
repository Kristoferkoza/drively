import Link from 'next/link';

import { ChevronRight, Star } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import { IconText } from '@/components/IconText';
import { ReviewCard } from '@/components/reviews/ReviewCard';
import type { Review } from '@/components/school-profile/schemas';
import type { SchoolSearchCapabilities } from '@/components/school-search/capabilities';
import { buildSchoolReviewsHref } from '@/components/school-search/routes';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import type { LicenseCategoryCode } from '@/lib/category';
import { appendQueryString } from '@/lib/routes';
import { formatReviewsCount } from '@/utils/reviewHelper';

interface SchoolReviewsCardProps {
    schoolUuid: string;
    capabilities: SchoolSearchCapabilities;
    reviewCount: number;
    reviews: Review[];
    selectedCategory: LicenseCategoryCode | null;
}

const PREVIEW_COUNT = 3;

/**
 * Null when the surface has no reviews page. The public catalogue shows the
 * previews it has and offers nothing further, rather than linking into the
 * panel and bouncing a stranger off a sign-in redirect.
 */
const getReviewsHref = (
    schoolUuid: string,
    capabilities: SchoolSearchCapabilities,
    selectedCategory: LicenseCategoryCode | null,
) => {
    const base = buildSchoolReviewsHref(schoolUuid, capabilities);
    if (!base) return null;

    const params = new URLSearchParams();
    if (selectedCategory) params.set('kategoria', selectedCategory);

    return appendQueryString(base, params.toString());
};

export const SchoolReviewsCard = ({
    schoolUuid,
    capabilities,
    reviewCount,
    reviews,
    selectedCategory,
}: SchoolReviewsCardProps) => {
    const preview = reviews.slice(0, PREVIEW_COUNT);
    const reviewsHref = getReviewsHref(
        schoolUuid,
        capabilities,
        selectedCategory,
    );
    const canShowAll = reviewCount > preview.length && reviewsHref !== null;

    return (
        <Card>
            <CardHeader>
                <div className="flex items-center justify-between">
                    <CardTitle>
                        <IconText icon={Star} size="sm">
                            Opinie kursantów
                        </IconText>
                    </CardTitle>
                    <span className="text-muted-foreground text-sm">
                        {formatReviewsCount(reviewCount)}
                    </span>
                </div>
            </CardHeader>

            <CardContent className="space-y-3">
                {preview.length === 0 ? (
                    <EmptyState
                        icon={Star}
                        title="Brak opinii"
                        description="Nie ma jeszcze opinii do wyświetlenia."
                        variant="inline"
                    />
                ) : (
                    preview.map((review) => (
                        <ReviewCard key={review.uuid} review={review} />
                    ))
                )}

                {canShowAll && (
                    <Button
                        asChild
                        variant="ghost"
                        icon={ChevronRight}
                        iconPosition="end"
                        className="w-full"
                    >
                        <Link href={reviewsHref}>Zobacz wszystkie opinie</Link>
                    </Button>
                )}
            </CardContent>
        </Card>
    );
};
