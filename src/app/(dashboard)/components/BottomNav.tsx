'use client';

import { usePathname } from 'next/navigation';

import { getMobileNavItems } from '../lib/constants';
import { BottomNavItem } from './BottomNavItem';
import { useDashboardNavState } from './DashboardNavStateProvider';

export const BottomNav = () => {
    const pathname = usePathname();
    const { navState } = useDashboardNavState();
    const navItems = getMobileNavItems(navState);

    return (
        <nav className="fixed right-0 bottom-0 left-0 z-50 md:hidden">
            <div className="border-border bg-background border-t shadow-lg dark:border-white/8 dark:bg-gray-950">
                <div className="flex items-center justify-around p-2">
                    {navItems.map(({ href, label, icon: Icon, badge }) => {
                        const isActive = pathname.startsWith(href);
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
                </div>
            </div>

            <div className="h-safe-area-inset-bottom bg-background dark:bg-gray-950" />
        </nav>
    );
};
