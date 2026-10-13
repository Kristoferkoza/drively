import type { LucideIcon } from 'lucide-react';

import { BgIcon, type BgIconColor } from '@/components/BgIcon';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { cn } from '@/lib/cn';

interface DashboardCardProps {
    title: string;
    icon: LucideIcon;
    iconColor?: BgIconColor;
    description?: React.ReactNode;
    children: React.ReactNode;
    /** Section marker: the one card per view that names the screen's subject. */
    marker?: boolean;
    contentClassName?: string;
    headerRight?: React.ReactNode;
}

export const DashboardCardWrapper = ({
    title,
    icon,
    iconColor = 'blue',
    description,
    children,
    marker,
    contentClassName,
    headerRight,
}: DashboardCardProps) => (
    <Card marker={marker}>
        <CardHeader className="space-y-0">
            <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                    <BgIcon icon={icon} color={iconColor} />

                    <div className="min-w-0">
                        <CardTitle className="wrap-break-word">
                            {title}
                        </CardTitle>
                        {description && (
                            <div className="text-muted-foreground mt-1 text-sm">
                                {description}
                            </div>
                        )}
                    </div>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                    {headerRight}
                </div>
            </div>
        </CardHeader>

        <CardContent className={cn('!pt-0', contentClassName)}>
            {children}
        </CardContent>
    </Card>
);
