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
        <aside className="hidden h-screen w-64 flex-col border-r border-gray-200 bg-white md:flex">
            <div className="shrink-0 p-6">
                <LogoLink />
            </div>

            <nav className="scrollbar-thin flex flex-1 flex-col justify-between overflow-y-auto px-6 pb-6">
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

                    <WorkNavSection navState={navState} pathname={pathname} />
                </ul>

                <ul className="pt-4 mt-4 border-t space-y-2">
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
