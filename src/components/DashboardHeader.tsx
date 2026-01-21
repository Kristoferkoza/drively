import type { LucideIcon } from 'lucide-react';

import { BgIcon } from '@/components/BgIcon';

import { cn } from '@/lib/cn';

interface DashboardHeaderProps extends React.HTMLAttributes<HTMLDivElement> {
    icon: LucideIcon;
    title: string;
    description?: string;
    iconColor?: 'white' | 'gray' | 'blue' | 'purple';
}

export const DashboardHeader = ({
    icon,
    title,
    description,
    iconColor = 'blue',
    className,
    ...props
}: DashboardHeaderProps) => {
    return (
        <div className={cn('flex items-center gap-4', className)} {...props}>
            <BgIcon icon={icon} color={iconColor} size="xl" />
            <div>
                <h1 className="text-foreground text-xl font-bold">{title}</h1>
                {description ? (
                    <p className="text-muted-foreground">{description}</p>
                ) : null}
            </div>
        </div>
    );
};
