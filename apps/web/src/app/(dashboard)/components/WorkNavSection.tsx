'use client';

import Link from 'next/link';

import { Briefcase, ChevronDown } from 'lucide-react';

import { getWorkSchoolSubItems } from '../lib/constants';
import type { DashboardNavState } from '../lib/schemas';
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
                isActive={pathname.startsWith(workSchools[0].href)}
            />
        );
    }

    const openByDefault = pathname.startsWith('/szkoly');

    return (
        <li>
            <details className="group space-y-2" open={openByDefault}>
                <summary className="hover:bg-muted text-muted-foreground hover:text-foreground flex cursor-pointer list-none items-center gap-3 rounded-md px-4 py-3 text-sm font-bold [&::-webkit-details-marker]:hidden">
                    <Briefcase className="size-5 shrink-0" aria-hidden="true" />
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
                            isActive={pathname.startsWith(item.href)}
                        />
                    ))}

                    <li>
                        <Link
                            href="/szkoly"
                            className="hover:bg-muted text-muted-foreground hover:text-foreground ml-8 flex items-center rounded-md px-4 py-2 text-sm font-bold"
                        >
                            Wszystkie szkoły
                        </Link>
                    </li>
                </ul>
            </details>
        </li>
    );
};
