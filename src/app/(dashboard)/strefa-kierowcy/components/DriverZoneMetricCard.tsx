import type { LucideIcon } from 'lucide-react';

import { Card, CardContent, CardHeader } from '@/components/ui/card';

interface DriverZoneMetricCardProps {
    label: string;
    value: number | string;
    description: string;
    icon?: LucideIcon;
}

export const DriverZoneMetricCard = ({
    label,
    value,
    description,
    icon: Icon,
}: DriverZoneMetricCardProps) => (
    <Card>
        <CardHeader className="space-y-1">
            <div className="flex items-center gap-2">
                {Icon && (
                    <Icon
                        className="text-primary size-5 shrink-0"
                        aria-hidden="true"
                    />
                )}
                <p className="text-muted-foreground text-sm">{label}</p>
            </div>
            <p className="text-3xl font-bold">{value}</p>
        </CardHeader>
        <CardContent>
            <p className="text-muted-foreground text-sm">{description}</p>
        </CardContent>
    </Card>
);
