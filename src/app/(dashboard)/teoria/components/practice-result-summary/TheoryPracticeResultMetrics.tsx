import { MetricTile, MetricTileGrid } from '@/components/metrics';

import { formatPercent } from '@/lib/formatters/number';

interface TheoryPracticeResultMetricsProps {
    correctAnswers: number;
    totalAnswers: number;
    score: number;
    modeLabel: string;
}

export const TheoryPracticeResultMetrics = ({
    correctAnswers,
    totalAnswers,
    score,
    modeLabel,
}: TheoryPracticeResultMetricsProps) => (
    <MetricTileGrid className="sm:grid-cols-3 xl:grid-cols-3">
        <MetricTile
            variant="bordered"
            label="Poprawne"
            value={`${correctAnswers}/${totalAnswers}`}
            valueClassName="text-2xl font-bold tabular-nums"
        />
        <MetricTile
            variant="bordered"
            label="Wynik"
            value={formatPercent(score)}
            valueClassName="text-2xl font-bold tabular-nums"
        />
        <MetricTile
            variant="bordered"
            label="Tryb"
            value={modeLabel}
            valueClassName="text-lg font-bold"
        />
    </MetricTileGrid>
);
