import type { LucideIcon } from 'lucide-react';

import { IconText } from '@/components/IconText';

interface InfoStatProps {
    icon: LucideIcon;
    label: string;
    value: string;
}

export const CourseStat = ({ icon, label, value }: InfoStatProps) => (
    <div>
        <IconText
            icon={icon}
            className="text-muted-foreground gap-1"
            iconClassName="size-3"
        >
            {label}
        </IconText>
        <p className="text-foreground font-bold tabular-nums">{value}</p>
    </div>
);
