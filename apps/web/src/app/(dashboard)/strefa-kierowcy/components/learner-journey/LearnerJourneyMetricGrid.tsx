import { Card, CardContent } from '@/components/ui/card';

import type { LearnerJourneyMetric } from './learnerJourneyData';

interface LearnerJourneyMetricGridProps {
    metrics: LearnerJourneyMetric[];
}

export const LearnerJourneyMetricGrid = ({
    metrics,
}: LearnerJourneyMetricGridProps) => (
    <div className="grid gap-3 md:grid-cols-3">
        {metrics.map((metric) => (
            <Card key={metric.label} variant="compact">
                <CardContent className="space-y-1 p-4">
                    <p className="text-muted-foreground text-xs">
                        {metric.label}
                    </p>
                    <p className="text-2xl font-bold">{metric.value}</p>
                    <p className="text-muted-foreground text-xs">
                        {metric.description}
                    </p>
                </CardContent>
            </Card>
        ))}
    </div>
);
