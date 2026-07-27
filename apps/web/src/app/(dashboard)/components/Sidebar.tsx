'use client';

import { usePathname } from 'next/navigation';

import { LogoLink } from '@/components/LogoLink';
import { ThemeToggle } from '@/components/theme/ThemeToggle';

import { getSidebarBottomItems, getSidebarNavItems } from '../lib/constants';
import { isRouteActive } from '../lib/utils';
import { useDashboardNavState } from './DashboardNavStateProvider';
import { SidebarItem } from './SidebarItem';
import { WorkNavSection } from './WorkNavSection';

export const Sidebar = () => {
    const pathname = usePathname();
    const { navState } = useDashboardNavState();

    const navItems = getSidebarNavItems(navState);
    const bottomItems = getSidebarBottomItems(navState);

    return (
        <aside className="bg-surface border-border hidden h-dvh w-64 flex-col border-r md:flex">
            <div className="shrink-0 px-5 py-6">
                <LogoLink href="/strona-glowna" />
            </div>

            <nav
                className="custom-scrollbar flex min-h-0 flex-1 flex-col justify-between overflow-y-auto px-4 pb-4"
                aria-label="Nawigacja główna"
            >
                <ul className="space-y-1">
                    {navItems.map(({ href, label, icon, badge }) => {
                        const isActive = isRouteActive(pathname, href);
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

                <div className="border-border mt-4 space-y-1 border-t pt-4">
                    <ul className="space-y-1">
                        {bottomItems.map(({ href, label, icon, badge }) => {
                            const isActive = isRouteActive(pathname, href);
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
