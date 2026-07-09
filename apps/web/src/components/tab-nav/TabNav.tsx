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
    defaultValue?: string;
    className?: string;
    contentClassName?: string;
    children: React.ReactNode;
}

export const TabNav = ({
    baseHref,
    options,
    defaultValue,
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

    const activeTabValue = optionsMapped.find((o) => o.active)?.value;
    const defaultTabActive =
        activeTabValue === (defaultValue ?? options[0].value);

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

            <TabNavContent
                pending={pending}
                rounded={!defaultTabActive}
                className={contentClassName}
            >
                {children}
            </TabNavContent>
        </div>
    );
};

interface TabNavListProps {
    disabled: boolean;
    children: React.ReactNode;
}

const TabNavList = ({ disabled, children }: TabNavListProps) => (
    <NavigationMenuPrimitive.List
        className={cn(
            'bg-muted/40 w-full rounded-2xl border p-1',
            'grid grid-cols-[repeat(auto-fit,minmax(10rem,1fr))] gap-x-2 gap-y-1',
            'max-sm:grid-cols-[repeat(auto-fit,minmax(3.25rem,1fr))] max-sm:gap-1',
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
    <NavigationMenuPrimitive.Item className="min-w-0">
        <NavigationMenuPrimitive.Link asChild>
            <Link
                href={href}
                replace
                onClick={() => startTransition(() => {})}
                aria-current={active ? 'page' : undefined}
                className={cn(
                    'group flex w-full items-center justify-center gap-2 rounded-lg px-3 py-2.5',
                    'focus-ring text-sm transition-colors',
                    active
                        ? 'bg-background text-foreground font-bold shadow-sm ring-1 ring-black/5'
                        : 'text-muted-foreground hover:bg-background/60 hover:text-foreground',
                )}
            >
                <Icon
                    className={cn(
                        'size-5 shrink-0 transition-colors sm:size-4',
                        active
                            ? 'text-foreground'
                            : 'text-muted-foreground group-hover:text-foreground',
                    )}
                    aria-hidden="true"
                />
                <span className="sr-only sm:not-sr-only">{children}</span>
                {badge != null && badge > 0 && (
                    <Badge variant="secondary">{badge}</Badge>
                )}
            </Link>
        </NavigationMenuPrimitive.Link>
    </NavigationMenuPrimitive.Item>
);

interface TabNavContentProps {
    pending: boolean;
    rounded: boolean;
    className?: string;
    children: React.ReactNode;
}

const TabNavContent = ({
    pending,
    className,
    children,
}: TabNavContentProps) => (
    <div
        className={cn(
            'bg-background rounded-2xl border p-6 shadow-sm',
            className,
        )}
        aria-busy={pending || undefined}
    >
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
