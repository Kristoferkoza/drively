'use client';

import { useMemo, useTransition, type TransitionStartFunction } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

import * as NavigationMenuPrimitive from '@radix-ui/react-navigation-menu';
import type { LucideIcon } from 'lucide-react';

import { Badge } from '@/components/ui/badge';

import { cn } from '@/lib/cn';

import type { TabOption } from './types';
import { isHrefActive, isHrefExactActive, joinHrefs } from './utils';

interface TabOptionMapped extends TabOption {
    href: string;
    active: boolean;
}

interface TabNavProps {
    baseHref: string;
    options: TabOption[];
    className?: string;
    contentClassName?: string;
    children: React.ReactNode;
}

export const TabNav = ({
    baseHref,
    options,
    className,
    contentClassName,
    children,
}: TabNavProps) => {
    const [pending, startTransition] = useTransition();
    const pathname = usePathname();

    const optionsMapped: TabOptionMapped[] = useMemo(
        () =>
            options.map((option) => {
                const href = option.href ?? joinHrefs(baseHref, option.value);
                const active = option.exact
                    ? isHrefExactActive(pathname, href)
                    : isHrefActive(pathname, href);
                return { ...option, href, active };
            }),
        [baseHref, options, pathname],
    );

    if (!options.length) return null;

    return (
        <div className={cn('flex flex-col gap-6', className)}>
            <NavigationMenuPrimitive.Root>
                <TabNavList disabled={pending}>
                    {optionsMapped.map((option) => (
                        <TabNavLink
                            key={option.value}
                            href={option.href}
                            active={option.active}
                            icon={option.icon}
                            badge={option.badge}
                            startTransition={startTransition}
                        >
                            {option.label}
                        </TabNavLink>
                    ))}
                </TabNavList>
            </NavigationMenuPrimitive.Root>

            <TabNavContent pending={pending} className={contentClassName}>
                {children}
            </TabNavContent>
        </div>
    );
};

interface TabNavListProps {
    disabled: boolean;
    children: React.ReactNode;
}

/**
 * Tabs read as a rail, not as a pill switcher.
 *
 * The track-plus-white-pill treatment is the default shadcn segmented control
 * and it looked borrowed. A line under the bar with the active item sitting on
 * a thicker segment of that line is the idiom of a working tool, costs no fill
 * and no shadow, and survives nine tabs by scrolling instead of shrinking the
 * labels to icons.
 */
const TabNavList = ({ disabled, children }: TabNavListProps) => (
    <NavigationMenuPrimitive.List
        className={cn(
            'border-border custom-scrollbar flex w-full items-stretch gap-x-1 overflow-x-auto border-b',
            disabled && 'pointer-events-none opacity-70 select-none',
        )}
    >
        {children}
    </NavigationMenuPrimitive.List>
);

interface TabNavLinkProps {
    href: string;
    active: boolean;
    icon: LucideIcon;
    badge?: number;
    startTransition: TransitionStartFunction;
    children: React.ReactNode;
}

const TabNavLink = ({
    href,
    active,
    icon: Icon,
    badge,
    startTransition,
    children,
}: TabNavLinkProps) => (
    <NavigationMenuPrimitive.Item className="shrink-0">
        <NavigationMenuPrimitive.Link asChild>
            <Link
                href={href}
                replace
                onClick={() => startTransition(() => {})}
                aria-current={active ? 'page' : undefined}
                className={cn(
                    'group -mb-px flex items-center gap-2 border-b-2 px-3 py-2.5 whitespace-nowrap',
                    'focus-ring rounded-t-md text-sm transition-colors',
                    active
                        ? 'border-primary-text text-foreground font-bold'
                        : 'hover:border-border text-muted-foreground hover:text-foreground border-transparent',
                )}
            >
                <Icon
                    className={cn(
                        'size-4 shrink-0 transition-colors',
                        active
                            ? 'text-primary-text'
                            : 'text-muted-foreground group-hover:text-foreground',
                    )}
                    aria-hidden="true"
                />
                {/* The label stays visible at every width. Hiding it left the
                    operations module as nine unlabelled glyphs, two pairs of
                    which were indistinguishable. */}
                <span>{children}</span>
                {badge != null && badge > 0 && (
                    <Badge variant="primary" className="tabular-nums">
                        {badge}
                    </Badge>
                )}
            </Link>
        </NavigationMenuPrimitive.Link>
    </NavigationMenuPrimitive.Item>
);

interface TabNavContentProps {
    pending: boolean;
    className?: string;
    children: React.ReactNode;
}

const TabNavContent = ({
    pending,
    className,
    children,
}: TabNavContentProps) => (
    // No box around the tab body: the rail above already separates it, and a
    // panel here produced three nested frames on one screen (panel, card,
    // hand-rolled row) on every module of the product.
    <div className={className} aria-busy={pending || undefined}>
        <div
            className={cn(
                'transition-opacity',
                pending && 'pointer-events-none opacity-50 select-none',
            )}
        >
            {children}
        </div>
    </div>
);
