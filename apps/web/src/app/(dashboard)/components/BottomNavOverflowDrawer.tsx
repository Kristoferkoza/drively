'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { ThemeToggle } from '@/components/theme/ThemeToggle';
import { Badge } from '@/components/ui/badge';
import {
    Drawer,
    DrawerClose,
    DrawerContent,
    DrawerDescription,
    DrawerHeader,
    DrawerTitle,
    DrawerTrigger,
} from '@/components/ui/drawer';

import { cn } from '@/lib/cn';

import type { ResolvedNavItem } from '../lib/constants';
import type { DashboardNavState } from '../lib/schemas';
import { isRouteActive } from '../lib/utils';
import { BottomNavMoreButton } from './BottomNavMoreButton';

export const BottomNavOverflowDrawer = ({
    items,
    navState,
    isActive,
    open,
    onOpenChange,
}: {
    items: ResolvedNavItem[];
    navState: DashboardNavState;
    isActive: boolean;
    open: boolean;
    onOpenChange: (open: boolean) => void;
}) => {
    const pathname = usePathname();
    const badgeValue = items.reduce<number | null>((current, item) => {
        const nextValue = item.badge?.(navState) ?? null;
        if (!nextValue) return current;
        return Math.max(current ?? 0, nextValue);
    }, null);

    useEffect(() => {
        onOpenChange(false);
    }, [onOpenChange, pathname]);

    if (items.length === 0) return null;

    return (
        <Drawer open={open} onOpenChange={onOpenChange}>
            <DrawerTrigger asChild>
                <BottomNavMoreButton isActive={isActive} badge={badgeValue} />
            </DrawerTrigger>
            <DrawerContent className="mx-auto w-full max-w-xl overflow-hidden px-0 pb-[env(safe-area-inset-bottom)]">
                <div className="max-h-[calc(80vh-5rem)] overflow-y-auto overscroll-contain px-4 pb-6 sm:px-6">
                    <DrawerHeader className="px-0 text-left">
                        <DrawerTitle>Więcej</DrawerTitle>
                        <DrawerDescription>
                            Pozostałe widoki dostępne w panelu Drively.
                        </DrawerDescription>
                    </DrawerHeader>

                    <nav aria-label="Pozostałe widoki" className="pb-2">
                        <ul className="grid gap-2">
                            {items.map(({ href, label, icon: Icon, badge }) => {
                                const itemActive = isRouteActive(
                                    pathname,
                                    href,
                                );
                                const itemBadgeValue =
                                    badge?.(navState) ?? null;

                                return (
                                    <li key={href}>
                                        <DrawerClose asChild>
                                            <Link
                                                href={href}
                                                className={cn(
                                                    'focus-ring flex items-center gap-3 rounded-md px-4 py-3 transition-colors',
                                                    itemActive
                                                        ? 'text-info-text bg-blue-600/10 font-bold'
                                                        : 'hover:bg-muted text-foreground font-normal',
                                                )}
                                                aria-current={
                                                    itemActive
                                                        ? 'page'
                                                        : undefined
                                                }
                                            >
                                                <span
                                                    className={cn(
                                                        'size-2.5 shrink-0 rounded-[2px]',
                                                        itemActive
                                                            ? 'bg-primary-text'
                                                            : 'invisible',
                                                    )}
                                                    aria-hidden="true"
                                                />
                                                <Icon
                                                    className={cn(
                                                        'size-5 shrink-0',
                                                        itemActive
                                                            ? 'text-info-text'
                                                            : 'text-muted-foreground',
                                                    )}
                                                    aria-hidden="true"
                                                />
                                                <span className="min-w-0 flex-1 truncate text-sm">
                                                    {label}
                                                </span>
                                                {itemBadgeValue ? (
                                                    <Badge
                                                        variant="primary"
                                                        className="tabular-nums"
                                                    >
                                                        {itemBadgeValue > 99
                                                            ? '99+'
                                                            : itemBadgeValue}
                                                    </Badge>
                                                ) : null}
                                            </Link>
                                        </DrawerClose>
                                    </li>
                                );
                            })}
                        </ul>
                    </nav>

                    {/* Na telefonie ta szuflada jest jedynym miejscem, z
                        którego da się dosięgnąć motywu i dokumentów prawnych:
                        sidebar ze stopką znika poniżej 768 px. */}
                    <div className="border-border mt-4 space-y-2 border-t pt-4">
                        <ThemeToggle />
                        <nav
                            aria-label="Nawigacja stopki"
                            className="flex flex-wrap gap-x-4 gap-y-1 px-4"
                        >
                            <DrawerClose asChild>
                                <Link
                                    href="/regulamin"
                                    className="text-muted-foreground hover:text-foreground focus-ring rounded-sm text-sm"
                                >
                                    Regulamin
                                </Link>
                            </DrawerClose>
                            <DrawerClose asChild>
                                <Link
                                    href="/polityka-prywatnosci"
                                    className="text-muted-foreground hover:text-foreground focus-ring rounded-sm text-sm"
                                >
                                    Polityka prywatności
                                </Link>
                            </DrawerClose>
                        </nav>
                    </div>
                </div>
            </DrawerContent>
        </Drawer>
    );
};
