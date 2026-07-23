import Link from 'next/link';

import { ArrowRight } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

import { BgIcon, type BgIconColor } from '@/components/BgIcon';
import { IconText } from '@/components/IconText';
import { Badge, type BadgeVariant } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { cn } from '@/lib/cn';

export interface SchoolAreaMetric {
    label: string;
    value: string | number;
    variant?: BadgeVariant;
}

export interface SchoolAreaCardProps {
    title: string;
    description: string;
    href: string;
    icon: LucideIcon;
    iconColor?: BgIconColor;
    metrics: SchoolAreaMetric[];
    priority?: 'default' | 'attention';
}

export const SchoolAreaCard = ({
    title,
    description,
    href,
    icon,
    iconColor = 'blue',
    metrics,
    priority = 'default',
}: SchoolAreaCardProps) => (
    <Link href={href} className="group focus-ring block h-full rounded-2xl">
        <Card
            variant="interactive"
            className={cn(
                'h-full rounded-2xl',
                priority === 'attention' &&
                    'border-yellow-500/40 bg-yellow-500/8',
            )}
        >
            <CardHeader className="p-4 pb-0 sm:p-5 sm:pb-0">
                <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-3">
                        <BgIcon icon={icon} color={iconColor} size="lg" />
                        <div className="min-w-0 space-y-1">
                            <CardTitle className="truncate text-base">
                                {title}
                            </CardTitle>
                            <p className="text-muted-foreground line-clamp-2 text-sm">
                                {description}
                            </p>
                        </div>
                    </div>

                    <ArrowRight
                        className="text-muted-foreground group-hover:text-primary-text mt-1 size-4 shrink-0 transition-all group-hover:translate-x-1"
                        aria-hidden="true"
                    />
                </div>
            </CardHeader>

            <CardContent className="flex flex-1 flex-col justify-end gap-3 p-4 pt-4 sm:p-5 sm:pt-4">
                <div className="flex flex-wrap gap-2">
                    {metrics.map((metric) => (
                        <Badge
                            key={`${metric.label}-${metric.value}`}
                            variant={metric.variant ?? 'secondary'}
                            className="max-w-full justify-start"
                        >
                            <span className="truncate">
                                {metric.label}: {metric.value}
                            </span>
                        </Badge>
                    ))}
                </div>

                <IconText
                    as="span"
                    icon={ArrowRight}
                    iconPosition="end"
                    size="sm"
                    className="text-primary-text font-bold"
                >
                    Przejdź
                </IconText>
            </CardContent>
        </Card>
    </Link>
);
