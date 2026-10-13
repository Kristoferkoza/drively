'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { SupportReportDialog } from '@/components/support/SupportReportDialog';
import { ThemeToggle } from '@/components/theme/ThemeToggle';
import { Badge } from '@/components/ui/badge';
import {
    Sheet,
    SheetClose,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
} from '@/components/ui/sheet';

import { LogoutButton } from '@/app/(auth)/wyloguj/components/LogoutButton';
import { BRAND_NAME } from '@/lib/brand';
import { cn } from '@/lib/cn';
import { legalRoutes } from '@/lib/routes';

import type { ResolvedNavItem } from '../lib/constants';
import type { DashboardNavState } from '../lib/schemas';
import { isRouteActive } from '../lib/utils';
import { AccountIdentity, type DashboardAccount } from './AccountMenu';
import { BottomNavMoreButton } from './BottomNavMoreButton';

// One per row and thumb high: the sheet exists only on a phone.
const FOOTER_LINK_CLASS =
    'text-muted-foreground hover:text-foreground focus-visible:focus-ring inline-flex min-h-11 items-center rounded-md text-sm';

export const BottomNavOverflowSheet = ({
    items,
    account,
    navState,
    isActive,
    open,
    onOpenChange,
}: {
    items: ResolvedNavItem[];
    account: DashboardAccount;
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

    return (
        <Sheet open={open} onOpenChange={onOpenChange}>
            <SheetTrigger asChild>
                <BottomNavMoreButton isActive={isActive} badge={badgeValue} />
            </SheetTrigger>
            <SheetContent
                side="bottom"
                className="mx-auto max-h-[80vh] w-full max-w-xl overflow-hidden px-0 pb-[env(safe-area-inset-bottom)]"
            >
                <div className="max-h-[calc(80vh-5rem)] overflow-y-auto overscroll-contain px-4 pb-6 sm:px-6">
                    <SheetHeader className="px-0 pr-12 text-left">
                        <SheetTitle>Więcej</SheetTitle>
                        <SheetDescription>
                            Pozostałe widoki dostępne w panelu {BRAND_NAME}.
                        </SheetDescription>
                    </SheetHeader>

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
                                        <SheetClose asChild>
                                            <Link
                                                href={href}
                                                className={cn(
                                                    'focus-visible:focus-ring flex items-center gap-3 rounded-md px-4 py-3 transition-colors',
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
                                                        {itemBadgeValue}
                                                    </Badge>
                                                ) : null}
                                            </Link>
                                        </SheetClose>
                                    </li>
                                );
                            })}
                        </ul>
                    </nav>

                    {/* On a phone this sheet is the only place the theme, the
                        legal documents and signing out can be reached from: the
                        sidebar that carries them disappears below 768 px. */}
                    <div className="border-border mt-4 space-y-2 border-t pt-4">
                        <ThemeToggle />
                        <nav
                            aria-label="Nawigacja stopki"
                            className="flex flex-col items-start px-4"
                        >
                            <SheetClose asChild>
                                <Link
                                    href={legalRoutes.terms.format()}
                                    className={FOOTER_LINK_CLASS}
                                >
                                    Regulamin
                                </Link>
                            </SheetClose>
                            <SheetClose asChild>
                                <Link
                                    href={legalRoutes.privacy.format()}
                                    className={FOOTER_LINK_CLASS}
                                >
                                    Polityka prywatności
                                </Link>
                            </SheetClose>
                            {/* The footer that carries it is hidden below 768 px, so the
                                phone reaches the report here. */}
                            <SupportReportDialog
                                surface="WEB_APP"
                                triggerClassName={FOOTER_LINK_CLASS}
                            />
                        </nav>
                        <div className="border-border flex flex-col gap-3 border-t px-4 pt-4">
                            <AccountIdentity account={account} />
                            <LogoutButton variant="outline" />
                        </div>
                    </div>
                </div>
            </SheetContent>
        </Sheet>
    );
};
