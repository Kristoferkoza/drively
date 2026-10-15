import { CalendarClock, CircleCheck, CircleX, Percent } from 'lucide-react';

import { EntitySummaryCards } from '@/components/entity/EntitySummaryCards';

import { formatPassRate } from '@/lib/formatters/number';

import {
    getPassRatePeriodNote,
    getPassRateScopeNote,
    type PracticalExamAttemptSummary,
} from '../lib/schemas';

interface PassRateSummaryCardsProps {
    summary: PracticalExamAttemptSummary;
    windowDays: number;
}

export const PassRateSummaryCards = ({
    summary,
    windowDays,
}: PassRateSummaryCardsProps) => (
    <div className="space-y-2">
        <p className="text-muted-foreground text-sm">
            {getPassRateScopeNote(summary.scope)}{' '}
            {getPassRatePeriodNote(windowDays)}
        </p>
        <EntitySummaryCards
            items={[
                {
                    label: 'Zdawalność praktyczna WORD',
                    value: formatPassRate(summary.passRate),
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
    </div>
);
