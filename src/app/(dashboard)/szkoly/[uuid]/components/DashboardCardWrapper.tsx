import Link from 'next/link';

import { ChevronRightIcon } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

import { BgIcon, type BgIconColor } from '@/components/BgIcon';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { cn } from '@/lib/cn';

interface DashboardCardProps {
    title: string;
    schoolUuid: string;
    href?: string;
    icon: LucideIcon;
    iconColor?: BgIconColor;
    description?: React.ReactNode;
    children: React.ReactNode;

    className?: string;
    contentClassName?: string;

    actionLabel?: string;
    headerRight?: React.ReactNode;
}

type CardInnerProps = Omit<DashboardCardProps, 'href' | 'schoolUuid'> & {
    clickable: boolean;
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
}: CardInnerProps) => (
    <Card
        className={cn(
            'rounded-2xl border transition-all',
            clickable && 'hover:border-primary/60 hover:shadow-md',
            className,
        )}
    >
        <CardHeader className="space-y-0">
            <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                    <BgIcon icon={icon} color={iconColor} />

                    <div className="min-w-0">
                        <CardTitle className="truncate text-base">{title}</CardTitle>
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
                              <span className="text-muted-foreground group-hover:text-primary group-hover:translate-x-1 duration-200 inline-flex items-center gap-1 text-sm transition-all">
                                  <span className='hidden xl:flex'>{actionLabel ?? 'Szczegóły'}</span>
                                  <ChevronRightIcon
                                      className="size-4"
                                      aria-hidden="true"
                                  />
                              </span>
                          )}
                </div>
            </div>
        </CardHeader>

        <CardContent className={cn('pt-0', contentClassName)}>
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
    className,
    contentClassName,
    actionLabel,
    headerRight,
}: DashboardCardProps) => {
    const clickable = Boolean(href);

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
        >
            {children}
        </CardInner>
    );

    if (!href) return inner;

    return (
        <Link
            href={`/szkoly/${schoolUuid}/${href}`}
            className="group focus-ring block rounded-2xl"
            aria-label={`${title} - przejdź do szczegółów`}
        >
            {inner}
        </Link>
    );
};
