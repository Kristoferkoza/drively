import { Star } from 'lucide-react';

import { Badge } from '@/components/ui/badge';

import { DashboardCardWrapper } from '../../components/DashboardCardWrapper';
import type { ReviewsStats } from '../../lib/dashboard-schemas';

export const ReviewsCard = ({
    schoolUuid,
    stats,
}: {
    schoolUuid: string;
    stats: ReviewsStats;
}) => {
    const formattedRating = stats.averageRating.toFixed(1);

    return (
        <DashboardCardWrapper
            title="Opinie i zdawalność"
            schoolUuid={schoolUuid}
            href="opinie"
            icon={Star}
            iconColor="yellow"
        >
            <div className="space-y-3 py-2">
                <div className="flex items-center justify-between gap-3">
                    <div>
                        <p className="text-3xl font-bold tabular-nums">
                            {formattedRating}
                        </p>
                        <p className="text-muted-foreground text-sm">
                            średnia ocen
                        </p>
                    </div>

                    <Badge variant="secondary">
                        {stats.reviewCount} opinii
                    </Badge>
                </div>

                {stats.latestReviews.length > 0 ? (
                    <div className="space-y-2">
                        {stats.latestReviews.slice(0, 2).map((review) => (
                            <div
                                key={review.uuid}
                                className="rounded-lg border px-3 py-2 text-sm"
                            >
                                <div className="flex items-center justify-between gap-2">
                                    <strong>{review.authorName}</strong>
                                    <span className="text-muted-foreground text-xs">
                                        {review.rating}/5
                                    </span>
                                </div>
                                {review.preview && (
                                    <p className="text-muted-foreground mt-1 line-clamp-2">
                                        {review.preview}
                                    </p>
                                )}
                            </div>
                        ))}
                    </div>
                ) : (
                    <p className="text-muted-foreground text-sm">
                        Brak opinii do wyświetlenia.
                    </p>
                )}
            </div>
        </DashboardCardWrapper>
    );
};
