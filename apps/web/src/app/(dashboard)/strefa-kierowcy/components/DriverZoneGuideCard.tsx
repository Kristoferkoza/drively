import Link from 'next/link';

import { ArrowRight, type LucideIcon } from 'lucide-react';

import { BgIcon, type BgIconColor } from '@/components/BgIcon';
import { IconText } from '@/components/IconText';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface DriverZoneGuideCardProps {
    title: string;
    description: string;
    href: string;
    icon: LucideIcon;
    color: BgIconColor;
    badge?: string;
    actionLabel?: string;
}

export const DriverZoneGuideCard = ({
    title,
    description,
    href,
    icon: Icon,
    color,
    badge,
    actionLabel = 'Zobacz materiały',
}: DriverZoneGuideCardProps) => (
    <Link href={href} className="group block h-full rounded-md">
        <Card className="group-hover:border-primary/40 h-full transition-colors">
            <CardHeader className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                    <BgIcon icon={Icon} color={color} />
                    {badge && <Badge variant="secondary">{badge}</Badge>}
                </div>
                <div className="space-y-2">
                    <CardTitle className="text-balance">{title}</CardTitle>
                    <p className="text-muted-foreground text-sm">
                        {description}
                    </p>
                </div>
            </CardHeader>
            <CardContent>
                <IconText
                    as="span"
                    icon={ArrowRight}
                    iconPosition="end"
                    iconTone="primary"
                    size="sm"
                    iconClassName="transition-transform group-hover:translate-x-1"
                    className="text-primary-text inline-flex font-bold"
                >
                    {actionLabel}
                </IconText>
            </CardContent>
        </Card>
    </Link>
);
