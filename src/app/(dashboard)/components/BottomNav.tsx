'use client';

import { usePathname } from 'next/navigation';

import { getMobileNavItems } from '../lib/constants';
import type { DashboardNavState } from '../lib/schemas';
import { BottomNavItem } from './BottomNavItem';

export const BottomNav = ({ navState }: { navState: DashboardNavState }) => {
    const pathname = usePathname();
    const navItems = getMobileNavItems(navState);

    return (
        <nav className="fixed right-0 bottom-0 left-0 z-50 md:hidden">
            <div className="border-t border-gray-200 bg-white shadow-lg">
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

            <div className="h-safe-area-inset-bottom bg-white" />
        </nav>
    );
};
