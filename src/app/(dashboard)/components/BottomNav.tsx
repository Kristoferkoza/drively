'use client';

import { useState } from 'react';

import { usePathname } from 'next/navigation';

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
    const primaryItems = getPrimaryMobileNavItems(navState);
    const overflowItems = getOverflowMobileNavItems(navState);
    const isOverflowActive = overflowItems.some((item) =>
        isRouteActive(pathname, item.href),
    );

    return (
        <nav className="fixed right-0 bottom-0 left-0 z-50 md:hidden">
            <div className="border-border bg-surface border-t shadow-lg">
                <div className="flex items-center justify-around p-2">
                    {primaryItems.map(({ href, label, icon: Icon, badge }) => {
                        const isActive = isRouteActive(pathname, href);
                        const badgeValue = badge?.(navState) ?? null;

                        return (
                            <BottomNavItem
                                key={href}
                                label={label}
                                href={href}
                                icon={Icon}
                                isActive={isActive}
                                badge={badgeValue}
                            />
                        );
                    })}

                    <BottomNavOverflowDrawer
                        items={overflowItems}
                        navState={navState}
                        isActive={isOverflowActive}
                        open={overflowOpen}
                        onOpenChange={setOverflowOpen}
                    />
                </div>
            </div>

            <div className="h-safe-area-inset-bottom bg-surface" />
        </nav>
    );
};
