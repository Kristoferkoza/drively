import { Clock3, Eye, EyeOff, MessageSquareText, Star } from 'lucide-react';

import { EntitySummaryCards } from '@/components/entity/EntitySummaryCards';

import { EMPTY_RATING_LABEL, formatRating } from '@/lib/formatters/number';
import { appendQueryString, schoolRoutes } from '@/lib/routes';

import type { SchoolReviewsSummary } from '../lib/schemas';

interface ReviewsSummaryCardsProps {
    summary: SchoolReviewsSummary;
    schoolSlug: string;
    /** The status the list is filtered to, so the pending tile reads as selected and clears it. */
    activeStatus: string;
}

const PENDING_STATUS = 'pending';

export const ReviewsSummaryCards = ({
    summary,
    schoolSlug,
    activeStatus,
}: ReviewsSummaryCardsProps) => {
    const list = schoolRoutes.reviews.format({ schoolSlug });
    const pendingSelected = activeStatus === PENDING_STATUS;

    return (
        <EntitySummaryCards
            items={[
                {
                    label: 'Średnia ocena',
                    value: formatRating(summary.averageRating, {
                        fallback: EMPTY_RATING_LABEL,
                    }),
                    helper: 'Na podstawie publicznych opinii',
                    icon: Star,
                },
                {
                    label: 'Wszystkie opinie',
                    value: summary.allCount,
                    icon: MessageSquareText,
                },
                {
                    label: 'Publiczne',
                    value: summary.publicCount,
                    icon: Eye,
                },
                {
                    label: 'Oczekujące',
                    value: summary.pendingCount,
                    icon: Clock3,
                    href: pendingSelected
                        ? list
                        : appendQueryString(list, `status=${PENDING_STATUS}`),
                    current: pendingSelected,
                },
                {
                    label: 'Ukryte',
                    value: summary.hiddenCount,
                    icon: EyeOff,
                },
            ]}
        />
    );
};
