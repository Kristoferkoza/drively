import type { ReactNode } from 'react';

import { MetricTile } from '@/components/metrics';

interface PricingMetricTileProps {
    value: ReactNode;
    label: string;
}

export const PricingMetricTile = ({ value, label }: PricingMetricTileProps) => (
    <MetricTile variant="centered" value={value} label={label} />
);
