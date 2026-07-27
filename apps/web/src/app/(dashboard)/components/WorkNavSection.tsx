'use client';

import { Briefcase, ChevronDown } from 'lucide-react';

import { getWorkSchoolSubItems } from '../lib/constants';
import type { DashboardNavState } from '../lib/schemas';
import { isRouteActive } from '../lib/utils';
import { SchoolSubItem } from './SchoolSubItem';
import { SidebarItem } from './SidebarItem';

export const WorkNavSection = ({
    navState,
    pathname,
}: {
    navState: DashboardNavState;
    pathname: string;
}) => {
    const workSchools = getWorkSchoolSubItems(navState);
    if (workSchools.length === 0) return null;

    // If only one school exists, render a single nav item linking directly to that school.
    if (workSchools.length === 1) {
        return (
            <SidebarItem
                label="Praca"
                href={workSchools[0].href}
                icon={Briefcase}
                isActive={isRouteActive(pathname, workSchools[0].href)}
            />
        );
    }

    const openByDefault = pathname.startsWith('/szkoly');

    return (
        <li>
            <details className="group space-y-2" open={openByDefault}>
                <summary className="hover:bg-muted text-foreground flex cursor-pointer list-none items-center gap-3 rounded-md px-4 py-3 text-sm font-normal [&::-webkit-details-marker]:hidden">
                    {/* Invisible marker keeps the section header aligned with
                        the items below it. */}
                    <span
                        className="invisible size-2.5 shrink-0"
                        aria-hidden="true"
                    />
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
                        href="/szkoly"
                        label="Wszystkie szkoły"
                        isActive={pathname === '/szkoly'}
                    />
                </ul>
            </details>
        </li>
    );
};
