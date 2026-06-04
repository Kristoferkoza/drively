import { Percent } from 'lucide-react';

import { formatPercent } from '@/lib/formatters/number';

import { DashboardCardWrapper } from '../../components/DashboardCardWrapper';
import type { ReviewsStats } from '../../lib/dashboard-schemas';

interface PassRateCardProps {
    schoolUuid: string;
    stats: ReviewsStats;
}

export const PassRateCard = ({ schoolUuid, stats }: PassRateCardProps) => (
    <DashboardCardWrapper
        title="Zdawalność"
        schoolUuid={schoolUuid}
        href="zdawalnosc"
        icon={Percent}
        iconColor="green"
        description="Praktyczne egzaminy WORD"
    >
        <div className="space-y-4 py-2">
            <div>
                <p className="text-3xl font-bold tabular-nums">
                    {formatPercent(stats.passRate)}
                </p>
                <p className="text-muted-foreground text-sm">
                    realna zdawalność praktyczna WORD
                </p>
            </div>

            <p className="text-muted-foreground text-sm leading-relaxed">
                Statystyka jest liczona z podejść kursantów do praktycznego
                egzaminu państwowego oznaczonych jako zdane albo niezdane.
            </p>
        </div>
    </DashboardCardWrapper>
);
