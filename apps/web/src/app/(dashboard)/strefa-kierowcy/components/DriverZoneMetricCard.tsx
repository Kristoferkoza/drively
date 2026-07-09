import type { LucideIcon } from 'lucide-react';

import { IconText } from '@/components/IconText';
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
            {Icon ? (
                <IconText
                    icon={Icon}
                    iconTone="primary"
                    className="text-muted-foreground"
                >
                    <p className="text-sm">{label}</p>
                </IconText>
            ) : (
                <p className="text-muted-foreground text-sm">{label}</p>
            )}
            <p className="text-3xl font-bold">{value}</p>
        </CardHeader>
        <CardContent>
            <p className="text-muted-foreground text-sm">{description}</p>
        </CardContent>
    </Card>
);
