'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { Briefcase } from 'lucide-react';

import { LogoLink } from '@/components/LogoLink';

import { cn } from '@/lib/cn';

import {
    getSidebarBottomItems,
    getSidebarNavItems,
    getWorkSchoolSubItems,
} from '../lib/constants';
import type { DashboardNavState } from '../lib/schemas';
import { SidebarItem } from './SidebarItem';

const SchoolSubItem = ({
    href,
    label,
    isActive,
}: {
    href: string;
    label: string;
    isActive: boolean;
}) => (
    <li>
        <Link
            href={href}
            className={cn(
                'flex items-center rounded-md px-4 py-2 text-sm font-semibold transition-all duration-200',
                'ml-8', // indent under "Praca"
                isActive
                    ? 'bg-gray-100 text-blue-600'
                    : 'text-gray-600 hover:bg-gray-100/50 hover:text-gray-950',
            )}
            aria-current={isActive ? 'page' : undefined}
        >
            <span className="truncate">{label}</span>
        </Link>
    </li>
);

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
                <div className="space-y-4">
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
                        <details className="space-y-2" open={openWorkByDefault}>
                            <summary className="flex cursor-pointer items-center gap-3 rounded-md px-4 py-3 font-bold text-gray-600 hover:bg-gray-100/50 hover:text-gray-950">
                                <Briefcase
                                    className="size-5 shrink-0"
                                    aria-hidden="true"
                                />
                                <span className="flex-1">Praca</span>
                                <span className="text-gray-400">▾</span>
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
                                        className="ml-8 flex items-center rounded-md px-4 py-2 text-sm font-semibold text-gray-600 hover:bg-gray-100/50 hover:text-gray-950"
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
