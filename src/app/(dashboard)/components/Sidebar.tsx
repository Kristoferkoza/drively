'use client';

import { usePathname } from 'next/navigation';

import { LogoLink } from '@/components/LogoLink';
import { ThemeToggle } from '@/components/theme/ThemeToggle';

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
        <aside className="hidden h-screen w-64 flex-col border-r border-white/8 bg-gray-950 md:flex">
            <div className="shrink-0 px-5 py-6">
                <LogoLink href="/strona-glowna" dark />
            </div>

            <nav className="custom-scrollbar flex min-h-0 flex-1 flex-col justify-between overflow-y-auto px-4 pb-4">
                <ul className="space-y-1">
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

                <div className="mt-4 space-y-1 border-t border-white/8 pt-4">
                    <ul className="space-y-1">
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

                    <ThemeToggle />
                </div>
            </nav>
        </aside>
    );
};
