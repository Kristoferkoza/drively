import { Star } from 'lucide-react';

import { ReviewCard } from '@/components/reviews/ReviewCard';

import { DashboardCardWrapper } from '../../components/DashboardCardWrapper';
import type { ReviewsStats } from '../../lib/dashboard-schemas';
import { ReviewVisibilityBadge } from '../../opinie/components/ReviewVisibilityBadge';

const formatAverageRating = (rating: number): string =>
    rating > 0 ? rating.toFixed(1).replace('.', ',') : '—';

const reviewCountItems = (stats: ReviewsStats) => [
    {
        label: 'Zdawalność',
        value: `${stats.passRate}%`,
    },
    {
        label: 'Wszystkie',
        value: stats.allCount,
    },
    {
        label: 'Publiczne',
        value: stats.publicCount,
    },
    {
        label: 'Oczekujące',
        value: stats.pendingCount,
    },
    {
        label: 'Ukryte',
        value: stats.hiddenCount,
    },
];

interface ReviewsCountTileProps {
    label: string;
    value: number | string;
}

const ReviewsCountTile = ({ label, value }: ReviewsCountTileProps) => (
    <div className="rounded-lg border px-3 py-2">
        <p className="text-lg font-bold tabular-nums">{value}</p>
        <p className="text-muted-foreground text-xs">{label}</p>
    </div>
);

export const ReviewsCard = ({
    schoolUuid,
    stats,
}: {
    schoolUuid: string;
    stats: ReviewsStats;
}) => (
    <DashboardCardWrapper
        title="Opinie i zdawalność"
        schoolUuid={schoolUuid}
        href="opinie"
        icon={Star}
        iconColor="yellow"
        description="Opinie kursantów i zdawalność praktyczna WORD"
    >
        <div className="space-y-4 py-2">
            <div className="flex flex-col gap-3 xl:flex-row xl:items-end xl:justify-between">
                <div>
                    <p className="text-3xl font-bold tabular-nums">
                        {formatAverageRating(stats.averageRating)}
                    </p>
                    <p className="text-muted-foreground text-sm">
                        średnia ocena
                    </p>
                </div>

                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-5">
                    {reviewCountItems(stats).map((item) => (
                        <ReviewsCountTile
                            key={item.label}
                            label={item.label}
                            value={item.value}
                        />
                    ))}
                </div>
            </div>

            {stats.latestReviews.length > 0 ? (
                <div className="space-y-2">
                    <p className="text-sm font-bold">Ostatnie opinie</p>
                    {stats.latestReviews.slice(0, 3).map((review) => (
                        <ReviewCard
                            key={review.uuid}
                            review={review}
                            variant="compact"
                            statusSlot={
                                <ReviewVisibilityBadge status={review.status} />
                            }
                        />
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
