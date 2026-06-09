import Link from 'next/link';

import { ArrowRight, type LucideIcon } from 'lucide-react';

import { BgIcon, type BgIconColor } from '@/components/BgIcon';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader } from '@/components/ui/card';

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
    <Link href={href} className="group block h-full rounded-xl">
        <Card className="group-hover:border-primary/40 h-full transition-colors">
            <CardHeader className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                    <BgIcon icon={Icon} color={color} />
                    {badge && <Badge variant="secondary">{badge}</Badge>}
                </div>
                <div className="space-y-2">
                    <h2 className="text-lg font-bold text-balance">{title}</h2>
                    <p className="text-muted-foreground text-sm">
                        {description}
                    </p>
                </div>
            </CardHeader>
            <CardContent>
                <span className="text-primary inline-flex items-center gap-2 text-sm font-bold">
                    {actionLabel}
                    <ArrowRight
                        className="size-4 shrink-0 transition-transform group-hover:translate-x-1"
                        aria-hidden="true"
                    />
                </span>
            </CardContent>
        </Card>
    </Link>
);
