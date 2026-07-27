'use client';

import { useState } from 'react';
import { usePathname } from 'next/navigation';

import { useIsClient } from '@/hooks/use-is-client';

import {
    getOverflowMobileNavItems,
    getPrimaryMobileNavItems,
} from '../lib/constants';
import { isRouteActive } from '../lib/utils';
import { BottomNavItem } from './BottomNavItem';
import { BottomNavOverflowDrawer } from './BottomNavOverflowDrawer';
import { useDashboardNavState } from './DashboardNavStateProvider';

export const BottomNav = () => {
    const pathname = usePathname();
    const { navState } = useDashboardNavState();
    const [overflowOpen, setOverflowOpen] = useState(false);
    // Render client-side only. The overflow Drawer (vaul) generates an id for
    // aria-controls that is not stable between the server and client render,
    // which caused a hydration mismatch on every dashboard page. This bar is
    // mobile-only (md:hidden) and the main content already reserves space for
    // it (pb-20), so deferring to the client snapshot avoids the mismatch
    // without scheduling an extra render from an effect.
    const isClient = useIsClient();

    const primaryItems = getPrimaryMobileNavItems(navState);
    const overflowItems = getOverflowMobileNavItems(navState);
    const isOverflowActive = overflowItems.some((item) =>
        isRouteActive(pathname, item.href),
    );

    if (!isClient) return null;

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

                    <BottomNavOverflowDrawer
                        items={overflowItems}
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
