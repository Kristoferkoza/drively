'use client';

import { usePathname } from 'next/navigation';

import { LogoLink } from '@/components/LogoLink';

import { getSidebarBottomItems, getSidebarNavItems } from '../lib/constants';
import type { DashboardNavState } from '../lib/schemas';
import { SidebarItem } from './SidebarItem';
import { WorkNavSection } from './WorkNavSection';

export const Sidebar = ({ navState }: { navState: DashboardNavState }) => {
    const pathname = usePathname();

    const navItems = getSidebarNavItems(navState);
    const bottomItems = getSidebarBottomItems(navState);

    return (
        <aside className="hidden min-h-screen w-64 flex-col gap-6 border-r border-gray-200 bg-white p-6 md:flex">
            <LogoLink />

            <nav className="flex flex-1 flex-col justify-between">
                {/* Main navigation */}
                <ul className="space-y-2">
                    {navItems.map(({ href, label, icon: Icon, badge }) => {
                        const isActive = pathname.startsWith(href);
                        const badgeValue = badge?.(navState) ?? null;

                        return (
                            <SidebarItem
                                key={href}
                                label={label}
                                href={href}
                                icon={Icon}
                                isActive={isActive}
                                badge={badgeValue}
                            />
                        );
                    })}

                    {/* Work section (schools list) */}
                    <WorkNavSection navState={navState} pathname={pathname} />
                </ul>

                {/* Bottom items */}
                <ul className="space-y-2">
                    {bottomItems.map(({ href, label, icon: Icon, badge }) => {
                        const isActive = pathname.startsWith(href);
                        const badgeValue = badge?.(navState) ?? null;

                        return (
                            <SidebarItem
                                key={href}
                                label={label}
                                href={href}
                                icon={Icon}
                                isActive={isActive}
                                badge={badgeValue}
                            />
                        );
                    })}
                </ul>
            </nav>
        </aside>
    );
};
