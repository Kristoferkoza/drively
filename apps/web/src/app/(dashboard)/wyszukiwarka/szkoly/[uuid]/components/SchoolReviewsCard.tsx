import Link from 'next/link';

import { ChevronRight, Star } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import { IconText } from '@/components/IconText';
import { ReviewCard } from '@/components/reviews/ReviewCard';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import type { LicenseCategoryCode } from '@/lib/category';
import { appendQueryString, searchRoutes } from '@/lib/routes';
import { formatReviewsCount } from '@/utils/reviewHelper';

import type { Review } from '../lib/schemas';

interface SchoolReviewsCardProps {
    schoolUuid: string;
    reviewCount: number;
    reviews: Review[];
    selectedCategory: LicenseCategoryCode | null;
}

const PREVIEW_COUNT = 3;

const getReviewsHref = (
    schoolUuid: string,
    selectedCategory: LicenseCategoryCode | null,
) => {
    const params = new URLSearchParams();
    if (selectedCategory) params.set('kategoria', selectedCategory);

    const query = params.toString();
    return appendQueryString(
        searchRoutes.schoolReviews.format({ schoolUuid }),
        query,
    );
};

export const SchoolReviewsCard = ({
    schoolUuid,
    reviewCount,
    reviews,
    selectedCategory,
}: SchoolReviewsCardProps) => {
    const preview = reviews.slice(0, PREVIEW_COUNT);
    const canShowAll = reviewCount > preview.length;
    const reviewsHref = getReviewsHref(schoolUuid, selectedCategory);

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
                    <Button asChild variant="ghost" className="w-full">
                        <Link href={reviewsHref}>
                            Zobacz wszystkie opinie
                            <ChevronRight
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                        </Link>
                    </Button>
                )}
            </CardContent>
        </Card>
    );
};
