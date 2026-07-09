import type { ReactNode } from 'react';

import type { LucideIcon } from 'lucide-react';

import { MetricTile } from '@/components/metrics';

interface CourseInfoStatProps {
    icon: LucideIcon;
    label: string;
    value: ReactNode;
}

export const CourseInfoStat = ({ icon, label, value }: CourseInfoStatProps) => (
    <MetricTile
        variant="inline"
        icon={icon}
        label={label}
        value={value}
        labelClassName="gap-1"
    />
);
