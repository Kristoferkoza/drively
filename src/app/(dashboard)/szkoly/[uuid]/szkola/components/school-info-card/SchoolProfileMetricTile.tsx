import type { LucideIcon } from 'lucide-react';

import { MetricTile } from '@/components/metrics';

interface SchoolProfileMetricTileProps {
    icon: LucideIcon;
    label: string;
    value: string;
}

export const SchoolProfileMetricTile = ({
    icon,
    label,
    value,
}: SchoolProfileMetricTileProps) => (
    <MetricTile variant="soft" icon={icon} label={label} value={value} />
);
