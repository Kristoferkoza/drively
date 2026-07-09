import { CalendarClock, CircleCheck, CircleX, Percent } from 'lucide-react';

import { EntitySummaryCards } from '@/components/entity/EntitySummaryCards';

import { formatPercent } from '@/lib/formatters/number';

import type { PracticalExamAttemptSummary } from '../lib/schemas';

interface PassRateSummaryCardsProps {
    summary: PracticalExamAttemptSummary;
}

export const PassRateSummaryCards = ({
    summary,
}: PassRateSummaryCardsProps) => (
    <EntitySummaryCards
        items={[
            {
                label: 'Zdawalność praktyczna WORD',
                value: formatPercent(summary.passRate),
                helper: 'Tylko podejścia zdane i niezdane',
                icon: Percent,
            },
            {
                label: 'Podejścia liczone',
                value: summary.countedAttempts,
                helper: 'Zdane + niezdane',
                icon: CalendarClock,
            },
            {
                label: 'Zdane',
                value: summary.passedAttempts,
                icon: CircleCheck,
            },
            {
                label: 'Niezdane',
                value: summary.failedAttempts,
                icon: CircleX,
            },
        ]}
    />
);
