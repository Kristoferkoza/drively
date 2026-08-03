'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';

import { DrivelyLogo, LogoLink } from '@/components/LogoLink';
import { ThemeToggle } from '@/components/theme/ThemeToggle';

import { BRAND_NAME } from '@/lib/brand';
import { cn } from '@/lib/cn';

import { getSidebarBottomItems, getSidebarNavItems } from '../lib/constants';
import { SIDEBAR_COLLAPSED_COOKIE } from '../lib/sidebar-preference';
import { isRouteActive } from '../lib/utils';
import { useDashboardNavState } from './DashboardNavStateProvider';
import { SidebarItem } from './SidebarItem';
import { WorkNavSection } from './WorkNavSection';

const SidebarCollapseButton = ({
    collapsed,
    onClick,
    className,
}: {
    collapsed: boolean;
    onClick: () => void;
    className?: string;
}) => {
    const label = collapsed ? 'Rozwiń menu boczne' : 'Zwiń menu boczne';
    const Icon = collapsed ? PanelLeftOpen : PanelLeftClose;

    return (
        <button
            type="button"
            onClick={onClick}
            aria-expanded={!collapsed}
            aria-label={label}
            title={label}
            className={cn(
                'text-muted-foreground hover:text-foreground hover:bg-muted focus-visible:focus-ring inline-flex size-9 shrink-0 items-center justify-center rounded-md transition-colors',
                className,
            )}
        >
            <Icon className="size-5 shrink-0" aria-hidden="true" />
        </button>
    );
};

export const Sidebar = ({
    defaultCollapsed = false,
}: {
    defaultCollapsed?: boolean;
}) => {
    const pathname = usePathname();
    const { navState } = useDashboardNavState();
    const [collapsed, setCollapsed] = useState(defaultCollapsed);

    const navItems = getSidebarNavItems(navState);
    const bottomItems = getSidebarBottomItems(navState);

    const toggle = () => {
        const next = !collapsed;
        setCollapsed(next);
        // A cookie rather than local storage: the layout reads it on the server
        // and renders the right width immediately, so a collapsed rail does not
        // flash open on every page load.
        document.cookie = `${SIDEBAR_COLLAPSED_COOKIE}=${next ? '1' : '0'}; path=/; max-age=31536000; samesite=lax`;
    };

    return (
        <aside
            className={cn(
                'bg-surface border-border group hidden h-dvh flex-col border-r transition-[width] duration-200 md:flex',
                collapsed ? 'w-16' : 'w-64',
            )}
        >
            {/* The row is exactly as tall as the mark in both states. Left to
                itself it took the height of the wordmark's line box, which is
                taller than the 34px logo, so the logo centred against the text
                and sat lower than the same logo on the collapsed rail: the mark
                jumped every time the sidebar opened. */}
            <div
                className={cn(
                    'box-content flex h-9 shrink-0 items-center py-6',
                    collapsed ? 'justify-center px-2' : 'gap-2 px-5',
                )}
            >
                {collapsed ? (
                    // Collapsed, the mark and the expand button share one slot:
                    // the rail is too narrow to spend a row on a control that
                    // is used once. Stacking them keeps the slot the same size
                    // whichever is showing, so nothing shifts on hover.
                    <span className="relative size-[34px]">
                        <Link
                            href="/strona-glowna"
                            className="focus-visible:focus-ring absolute inset-0 rounded-md transition-opacity group-focus-within:opacity-0 group-hover:opacity-0"
                            aria-label={`${BRAND_NAME}, strona główna`}
                        >
                            <DrivelyLogo size={34} />
                        </Link>

                        {/* Opacity, not conditional rendering: the button stays
                            in the tab order and in the accessibility tree, so a
                            keyboard user reaches it and `focus-within` reveals
                            it. The last variant covers screens with no hover at
                            all, where a hover-only control would be a trap. */}
                        <SidebarCollapseButton
                            collapsed
                            onClick={toggle}
                            className="absolute inset-0 size-[34px] opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100"
                        />
                    </span>
                ) : (
                    <>
                        <LogoLink
                            href="/strona-glowna"
                            className="min-w-0 flex-1"
                        />
                        <SidebarCollapseButton
                            collapsed={false}
                            onClick={toggle}
                        />
                    </>
                )}
            </div>

            <nav
                className={cn(
                    'custom-scrollbar flex min-h-0 flex-1 flex-col justify-between overflow-y-auto pb-4',
                    collapsed ? 'px-2' : 'px-4',
                )}
                aria-label="Nawigacja główna"
            >
                <ul className="space-y-1">
                    {navItems.map(({ href, label, icon, badge }) => (
                        <SidebarItem
                            key={href}
                            label={label}
                            href={href}
                            icon={icon}
                            isActive={isRouteActive(pathname, href)}
                            badge={badge?.(navState) ?? null}
                            collapsed={collapsed}
                        />
                    ))}

                    <WorkNavSection
                        navState={navState}
                        pathname={pathname}
                        collapsed={collapsed}
                    />
                </ul>

                <div className="border-border mt-4 space-y-1 border-t pt-4">
                    <ul className="space-y-1">
                        {bottomItems.map(({ href, label, icon, badge }) => (
                            <SidebarItem
                                key={href}
                                label={label}
                                href={href}
                                icon={icon}
                                isActive={isRouteActive(pathname, href)}
                                badge={badge?.(navState) ?? null}
                                collapsed={collapsed}
                            />
                        ))}
                    </ul>

                    <ThemeToggle
                        compact={collapsed}
                        className={collapsed ? 'mx-auto' : undefined}
                    />
                </div>
            </nav>
        </aside>
    );
};
