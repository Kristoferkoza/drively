'use client';

import { useState } from 'react';
import { usePathname } from 'next/navigation';

import {
    getOverflowMobileNavItems,
    getPrimaryMobileNavItems,
} from '../lib/constants';
import { isRouteActive } from '../lib/utils';
import type { DashboardAccount } from './AccountMenu';
import { BottomNavItem } from './BottomNavItem';
import { BottomNavOverflowSheet } from './BottomNavOverflowSheet';
import { useDashboardNavState } from './DashboardNavStateProvider';

export const BottomNav = ({ account }: { account: DashboardAccount }) => {
    const pathname = usePathname();
    const { navState } = useDashboardNavState();
    const [overflowOpen, setOverflowOpen] = useState(false);
    const primaryItems = getPrimaryMobileNavItems(navState);
    const overflowItems = getOverflowMobileNavItems(navState);
    const isOverflowActive = overflowItems.some((item) =>
        isRouteActive(pathname, item.href),
    );

    return (
        <nav
            className="fixed right-0 bottom-0 left-0 z-50 md:hidden"
            aria-label="Nawigacja główna"
        >
            <div className="border-border bg-surface border-t">
                <div className="flex items-center justify-around p-2">
                    {primaryItems.map(
                        ({ href, label, shortLabel, icon: Icon, badge }) => {
                            const isActive = isRouteActive(pathname, href);
                            const badgeValue = badge?.(navState) ?? null;

                            return (
                                <BottomNavItem
                                    key={href}
                                    label={label}
                                    shortLabel={shortLabel}
                                    href={href}
                                    icon={Icon}
                                    isActive={isActive}
                                    badge={badgeValue}
                                />
                            );
                        },
                    )}

                    <BottomNavOverflowSheet
                        items={overflowItems}
                        account={account}
                        navState={navState}
                        isActive={isOverflowActive}
                        open={overflowOpen}
                        onOpenChange={setOverflowOpen}
                    />
                </div>
            </div>

            {/* Real clearance for the home indicator. The previous class does
                not exist in Tailwind, so the bar sat under the system gesture. */}
            <div className="bg-surface pb-[env(safe-area-inset-bottom)]" />
        </nav>
    );
};
