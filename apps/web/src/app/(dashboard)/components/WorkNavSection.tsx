'use client';

import { Briefcase, ChevronDown } from 'lucide-react';

import { schoolRoutes } from '@/lib/routes';

import { getWorkSchoolSubItems } from '../lib/constants';
import type { DashboardNavState } from '../lib/schemas';
import { isRouteActive } from '../lib/utils';
import { SchoolSubItem } from './SchoolSubItem';
import { SidebarItem } from './SidebarItem';

export const WorkNavSection = ({
    navState,
    pathname,
    collapsed = false,
}: {
    navState: DashboardNavState;
    pathname: string;
    collapsed?: boolean;
}) => {
    const workSchools = getWorkSchoolSubItems(navState);
    if (workSchools.length === 0) return null;

    // Collapsed, a rail of icons has no room for a list of school names, so the
    // item leads to the picker and the names live one click away.
    if (workSchools.length === 1 || collapsed) {
        return (
            <SidebarItem
                label="Praca"
                href={
                    workSchools.length === 1
                        ? workSchools[0].href
                        : schoolRoutes.list.format()
                }
                icon={Briefcase}
                // The item stands for the whole work area, not for one route:
                // matching only the school link left the sidebar unmarked on
                // the school picker, so the panel looked like nowhere.
                isActive={isRouteActive(pathname, schoolRoutes.list.format())}
                collapsed={collapsed}
            />
        );
    }

    const openByDefault = pathname.startsWith(schoolRoutes.list.format());

    return (
        <li>
            <details className="group space-y-2" open={openByDefault}>
                <summary className="hover:bg-muted text-foreground flex cursor-pointer list-none items-center gap-3 rounded-md px-4 py-3 text-sm font-normal [&::-webkit-details-marker]:hidden">
                    <Briefcase
                        className="text-muted-foreground size-5 shrink-0"
                        aria-hidden="true"
                    />
                    <span className="flex-1">Praca</span>
                    <ChevronDown
                        className="text-muted-foreground size-4 shrink-0 transition-transform duration-200 group-open:rotate-180"
                        aria-hidden="true"
                    />
                </summary>

                <ul className="space-y-1">
                    {workSchools.map((item) => (
                        <SchoolSubItem
                            key={item.key}
                            href={item.href}
                            label={item.label}
                            isActive={isRouteActive(pathname, item.href)}
                        />
                    ))}

                    <SchoolSubItem
                        href={schoolRoutes.list.format()}
                        label="Wszystkie szkoły"
                        isActive={pathname === schoolRoutes.list.format()}
                    />
                </ul>
            </details>
        </li>
    );
};
