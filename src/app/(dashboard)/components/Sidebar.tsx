'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { Briefcase, ChevronDown } from 'lucide-react';

import { LogoLink } from '@/components/LogoLink';

import {
    getSidebarBottomItems,
    getSidebarNavItems,
    getWorkSchoolSubItems,
} from '../lib/constants';
import type { DashboardNavState } from '../lib/schemas';
import { SchoolSubItem } from './SchoolSubItem';
import { SidebarItem } from './SidebarItem';

export const Sidebar = ({ navState }: { navState: DashboardNavState }) => {
    const pathname = usePathname();

    const navItems = getSidebarNavItems(navState);
    const bottomItems = getSidebarBottomItems(navState);

    const workSchools = getWorkSchoolSubItems(navState);
    const showWorkSection = workSchools.length > 0;

    const openWorkByDefault =
        pathname.startsWith('/szkoly') || workSchools.length <= 1;

    return (
        <aside className="hidden min-h-screen w-64 flex-col gap-6 border-r border-gray-200 bg-white p-6 md:flex">
            <LogoLink />

            <nav className="flex flex-1 flex-col justify-between">
                <div className="space-y-2">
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
                    </ul>

                    {/* Work section (schools list) */}
                    {showWorkSection ? (
                        <details className="group space-y-2" open={openWorkByDefault}>
                            <summary className="flex cursor-pointer items-center gap-3 rounded-md px-4 py-3 font-bold text-gray-600 hover:bg-gray-100/50 hover:text-gray-950">
                                <Briefcase
                                    className="size-5 shrink-0"
                                    aria-hidden="true"
                                />
                                <span className="flex-1">Praca</span>
                                <ChevronDown
                                    className="size-4 shrink-0 text-gray-400 transition-transform duration-200 group-open:rotate-180"
                                    aria-hidden="true"
                                />
                            </summary>

                            <ul className="space-y-1">
                                {workSchools.map((item) => (
                                    <SchoolSubItem
                                        key={item.key}
                                        href={item.href}
                                        label={item.label}
                                        isActive={pathname.startsWith(
                                            item.href,
                                        )}
                                    />
                                ))}

                                <li>
                                    <Link
                                        href="/szkoly"
                                        className="ml-8 flex items-center rounded-md px-4 py-2 text-sm font-bold text-gray-600 hover:bg-gray-100/50 hover:text-gray-950"
                                    >
                                        Wszystkie szkoły
                                    </Link>
                                </li>
                            </ul>
                        </details>
                    ) : null}
                </div>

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
