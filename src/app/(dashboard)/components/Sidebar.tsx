'use client';

import { usePathname } from 'next/navigation';

import { LogoLink } from '@/components/LogoLink';

import { getSidebarBottomItems, getSidebarNavItems } from '../lib/constants';
import { useDashboardNavState } from './DashboardNavStateProvider';
import { SidebarItem } from './SidebarItem';
import { WorkNavSection } from './WorkNavSection';

export const Sidebar = () => {
    const pathname = usePathname();
    const { navState } = useDashboardNavState();

    const navItems = getSidebarNavItems(navState);
    const bottomItems = getSidebarBottomItems(navState);

    return (
        <aside className="hidden h-screen w-64 flex-col border-r border-gray-200 bg-white md:flex">
            <div className="shrink-0 p-6">
                <LogoLink href="/strona-glowna" />
            </div>

            <nav className="custom-scrollbar flex min-h-0 flex-1 flex-col justify-between overflow-y-auto px-6 pb-6">
                <ul className="space-y-2">
                    {navItems.map(({ href, label, icon, badge }) => {
                        const isActive = pathname.startsWith(href);
                        const badgeValue = badge?.(navState) ?? null;

                        return (
                            <SidebarItem
                                key={href}
                                label={label}
                                href={href}
                                icon={icon}
                                isActive={isActive}
                                badge={badgeValue}
                            />
                        );
                    })}

                    <WorkNavSection navState={navState} pathname={pathname} />
                </ul>

                <ul className="mt-4 space-y-2 border-t pt-4">
                    {bottomItems.map(({ href, label, icon, badge }) => {
                        const isActive = pathname.startsWith(href);
                        const badgeValue = badge?.(navState) ?? null;

                        return (
                            <SidebarItem
                                key={href}
                                label={label}
                                href={href}
                                icon={icon}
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
