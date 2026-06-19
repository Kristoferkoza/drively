import Link from 'next/link';

import { cva } from 'class-variance-authority';
import { ChevronRightIcon } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

import { BgIcon, type BgIconColor, type BgIconSize } from '@/components/BgIcon';
import { IconText } from '@/components/IconText';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
    type CardVariant,
} from '@/components/ui/card';

import { cn } from '@/lib/cn';
import { schoolRoutes } from '@/lib/routes';

const dashboardCardHeaderVariants = cva('space-y-0', {
    variants: {
        variant: {
            default: '',
            interactive: '',
            summary: '',
            compact: '!p-4 !pb-0',
            flat: '!p-0 !pb-0',
        },
    },
    defaultVariants: {
        variant: 'default',
    },
});

const dashboardCardContentVariants = cva('!pt-0', {
    variants: {
        variant: {
            default: '',
            interactive: '',
            summary: '',
            compact: '!p-4 !pt-0',
            flat: '!p-0 !pt-4',
        },
    },
    defaultVariants: {
        variant: 'default',
    },
});

const dashboardCardTitleVariants = cva('truncate', {
    variants: {
        variant: {
            default: '',
            interactive: '',
            summary: '',
            compact: '!text-base',
            flat: '!text-base',
        },
    },
    defaultVariants: {
        variant: 'default',
    },
});

export type DashboardCardVariant = CardVariant;

const getIconSize = (variant: DashboardCardVariant): BgIconSize => {
    if (variant === 'compact' || variant === 'flat') return 'sm';
    if (variant === 'summary') return 'lg';
    return 'default';
};

interface DashboardCardProps {
    title: string;
    schoolUuid: string;
    href?: string;
    icon: LucideIcon;
    iconColor?: BgIconColor;
    description?: React.ReactNode;
    children: React.ReactNode;
    variant?: DashboardCardVariant;

    className?: string;
    contentClassName?: string;

    actionLabel?: string;
    headerRight?: React.ReactNode;
}

type CardInnerProps = Omit<DashboardCardProps, 'href' | 'schoolUuid'> & {
    clickable: boolean;
    resolvedVariant: DashboardCardVariant;
};

const CardInner = ({
    title,
    icon,
    iconColor = 'blue',
    description,
    children,
    className,
    contentClassName,
    actionLabel,
    headerRight,
    clickable,
    resolvedVariant,
}: CardInnerProps) => (
    <Card
        variant={resolvedVariant}
        className={cn(
            resolvedVariant !== 'compact' &&
                resolvedVariant !== 'flat' &&
                'rounded-2xl',
            className,
        )}
    >
        <CardHeader
            className={dashboardCardHeaderVariants({
                variant: resolvedVariant,
            })}
        >
            <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                    <BgIcon
                        icon={icon}
                        color={iconColor}
                        size={getIconSize(resolvedVariant)}
                    />

                    <div className="min-w-0">
                        <CardTitle
                            className={dashboardCardTitleVariants({
                                variant: resolvedVariant,
                            })}
                        >
                            {title}
                        </CardTitle>
                        {description && (
                            <div className="text-muted-foreground mt-1 text-sm">
                                {description}
                            </div>
                        )}
                    </div>
                </div>

                <div className="shrink-0">
                    {headerRight
                        ? headerRight
                        : clickable && (
                              <IconText
                                  as="span"
                                  icon={ChevronRightIcon}
                                  iconPosition="end"
                                  size="sm"
                                  iconClassName="group-hover:text-primary"
                                  className="text-muted-foreground group-hover:text-primary inline-flex transition-all duration-200 group-hover:translate-x-1"
                              >
                                  <span className="hidden md:flex">
                                      {actionLabel ?? 'Szczegóły'}
                                  </span>
                              </IconText>
                          )}
                </div>
            </div>
        </CardHeader>

        <CardContent
            className={cn(
                dashboardCardContentVariants({ variant: resolvedVariant }),
                contentClassName,
            )}
        >
            {children}
        </CardContent>
    </Card>
);

export const DashboardCardWrapper = ({
    title,
    schoolUuid,
    href,
    icon,
    iconColor,
    description,
    children,
    variant,
    className,
    contentClassName,
    actionLabel,
    headerRight,
}: DashboardCardProps) => {
    const clickable = Boolean(href);
    const resolvedVariant = variant ?? (clickable ? 'interactive' : 'default');

    const inner = (
        <CardInner
            title={title}
            icon={icon}
            iconColor={iconColor}
            description={description}
            className={className}
            contentClassName={contentClassName}
            actionLabel={actionLabel}
            headerRight={headerRight}
            clickable={clickable}
            resolvedVariant={resolvedVariant}
        >
            {children}
        </CardInner>
    );

    if (!href) return inner;

    const resolvedHref = href.startsWith('/')
        ? href
        : schoolRoutes.section.format({ schoolUuid, section: href });

    return (
        <Link
            href={resolvedHref}
            className="group focus-ring block rounded-2xl"
            aria-label={`${title} - przejdź do szczegółów`}
        >
            {inner}
        </Link>
    );
};
