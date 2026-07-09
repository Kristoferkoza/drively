import { Clock3, Eye, EyeOff, MessageSquareText, Star } from 'lucide-react';

import { EntitySummaryCards } from '@/components/entity/EntitySummaryCards';

import { EMPTY_RATING_LABEL, formatRating } from '@/lib/formatters/number';

import type { SchoolReviewsSummary } from '../lib/schemas';

interface ReviewsSummaryCardsProps {
    summary: SchoolReviewsSummary;
}

export const ReviewsSummaryCards = ({ summary }: ReviewsSummaryCardsProps) => (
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
            },
            {
                label: 'Ukryte',
                value: summary.hiddenCount,
                icon: EyeOff,
            },
        ]}
    />
);
