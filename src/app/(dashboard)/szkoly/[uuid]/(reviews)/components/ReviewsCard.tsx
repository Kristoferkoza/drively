import { Star } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import { ReviewCard } from '@/components/reviews/ReviewCard';
import { ReviewStatusBadge } from '@/components/status';

import { EMPTY_RATING_LABEL, formatRating } from '@/lib/formatters/number';

import { DashboardCardWrapper } from '../../components/DashboardCardWrapper';
import type { ReviewsStats } from '../../lib/dashboard-schemas';

const reviewCountItems = (stats: ReviewsStats) => [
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
        title="Opinie kursantów"
        schoolUuid={schoolUuid}
        href="opinie"
        icon={Star}
        iconColor="yellow"
        description="Średnia liczona z publicznych opinii"
    >
        <div className="space-y-4 py-2">
            <div className="flex flex-col gap-3 xl:flex-row xl:items-end xl:justify-between">
                <div>
                    <p className="text-3xl font-bold tabular-nums">
                        {formatRating(stats.averageRating, {
                            fallback: EMPTY_RATING_LABEL,
                        })}
                    </p>
                    <p className="text-muted-foreground text-sm">
                        średnia ocena
                    </p>
                </div>

                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 xl:grid-cols-2 2xl:grid-cols-4">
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
                    {stats.latestReviews.slice(0, 2).map((review) => (
                        <ReviewCard
                            key={review.uuid}
                            review={review}
                            variant="compact"
                            statusSlot={
                                <ReviewStatusBadge status={review.status} />
                            }
                        />
                    ))}
                </div>
            ) : (
                <EmptyState
                    icon={Star}
                    title="Brak opinii"
                    description="Nie ma jeszcze opinii do wyświetlenia."
                    variant="inline"
                />
            )}
        </div>
    </DashboardCardWrapper>
);
