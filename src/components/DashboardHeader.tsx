import type { LucideIcon } from 'lucide-react';

import { BgIcon, type BgIconColor } from '@/components/BgIcon';

import { cn } from '@/lib/cn';

interface DashboardHeaderProps extends React.HTMLAttributes<HTMLDivElement> {
    icon: LucideIcon;
    title: string;
    description?: string;
    iconColor?: BgIconColor;
}

export const DashboardHeader = ({
    icon,
    title,
    description,
    iconColor = 'blue',
    className,
    ...props
}: DashboardHeaderProps) => (
    <div className={cn('flex items-center gap-4', className)} {...props}>
        <BgIcon icon={icon} color={iconColor} size="xl" />
        <div>
            <h1 className="text-foreground text-xl font-bold">{title}</h1>
            {description && (
                <p className="text-muted-foreground">{description}</p>
            )}
        </div>
    </div>
);
