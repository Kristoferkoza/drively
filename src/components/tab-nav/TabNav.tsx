'use client';

import { useMemo, useTransition, type TransitionStartFunction } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

import * as NavigationMenuPrimitive from '@radix-ui/react-navigation-menu';
import type { LucideIcon } from 'lucide-react';

import { cn } from '@/lib/cn';

import type { TabOption } from './types';
import { isHrefActive, joinHrefs } from './utils';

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
                const href = joinHrefs(baseHref, option.value);
                const active = isHrefActive(pathname, href);
                return { ...option, href, active };
            }),
        [baseHref, options, pathname],
    );

    if (!options.length) return null;

    const activeTabValue = optionsMapped.find((o) => o.active)?.value;
    const defaultTabActive =
        activeTabValue === (defaultValue ?? options[0].value);

    return (
        <NavigationMenuPrimitive.Root
            className={cn('flex flex-col gap-6', className)}
        >
            <TabNavList disabled={pending}>
                {optionsMapped.map((option) => (
                    <TabNavLink
                        key={option.value}
                        href={option.href}
                        active={option.active}
                        icon={option.icon}
                        startTransition={startTransition}
                    >
                        {option.label}
                    </TabNavLink>
                ))}
            </TabNavList>

            <TabNavContent
                pending={pending}
                rounded={!defaultTabActive}
                className={contentClassName}
            >
                {children}
            </TabNavContent>
        </NavigationMenuPrimitive.Root>
    );
};

interface TabNavListProps {
    disabled: boolean;
    children: React.ReactNode;
}

const TabNavList = ({ disabled, children }: TabNavListProps) => (
    <NavigationMenuPrimitive.List
        className={cn(
            'bg-muted/50 inline-flex h-auto w-full flex-wrap items-center justify-center gap-1 rounded-xl p-1 text-gray-950',
            disabled && 'pointer-events-none select-none',
        )}
    >
        {children}
    </NavigationMenuPrimitive.List>
);

interface TabNavLinkProps {
    href: string;
    active: boolean;
    icon: LucideIcon;
    startTransition: TransitionStartFunction;
    children: React.ReactNode;
}

const TabNavLink = ({
    href,
    active,
    icon: Icon,
    startTransition,
    children,
}: TabNavLinkProps) => (
    <NavigationMenuPrimitive.Item>
        <NavigationMenuPrimitive.Link
            active={active}
            className={cn(
                'data-[state=active]:bg-card flex min-w-25 flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-sm transition-all data-[state=active]:shadow-sm',
            )}
            asChild
        >
            <Link href={href} replace onClick={() => startTransition(() => {})}>
                <Icon
                    className="size-4 shrink-0 text-gray-900"
                    aria-hidden="true"
                />
                <span className="hidden sm:inline">{children}</span>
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
            'h-full rounded-lg rounded-tl-lg bg-white p-8',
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
