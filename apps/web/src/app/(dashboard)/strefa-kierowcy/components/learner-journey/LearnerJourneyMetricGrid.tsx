import { MetricTile } from '@/components/metrics';

import type { LearnerJourneyMetric } from './learnerJourneyData';

interface LearnerJourneyMetricGridProps {
    metrics: LearnerJourneyMetric[];
}

export const LearnerJourneyMetricGrid = ({
    metrics,
}: LearnerJourneyMetricGridProps) => (
    <div className="grid gap-3 md:grid-cols-3">
        {metrics.map((metric) => (
            <MetricTile
                key={metric.label}
                variant="card"
                label={metric.label}
                value={metric.value}
                helper={metric.description}
            />
        ))}
    </div>
);
