import type { LucideIcon } from 'lucide-react';

import { IconText } from '@/components/IconText';

interface CourseInfoStatProps {
    icon: LucideIcon;
    label: string;
    value: string;
}

export const CourseInfoStat = ({ icon, label, value }: CourseInfoStatProps) => (
    <div>
        <IconText
            icon={icon}
            className="text-muted-foreground gap-1 text-xs"
            iconClassName="size-3"
        >
            {label}
        </IconText>
        <p className="text-foreground text-sm font-bold">{value}</p>
    </div>
);
