import Link from 'next/link';

import { Check, ChevronsUpDown } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

import { schoolRoutes } from '@/lib/routes';
import { DATA_SCOPE_LABELS } from '@/lib/work-permissions';

import type { SchoolMemberships } from '../../lib/schemas';

interface SchoolSwitcherProps {
    memberships: SchoolMemberships;
    activeSchoolSlug: string;
}

// IDENT-03: someone who works at two schools should not have to walk back out of
// the panel to reach the other one. Which school a page shows is still decided
// by the slug in its URL and re-checked against the membership on every request
//, this only saves the walk, it does not carry any authority of its own.
//
// One membership means nothing to switch between, so the control stays out of
// the way entirely rather than rendering a menu with a single entry.
export const SchoolSwitcher = ({
    memberships,
    activeSchoolSlug,
}: SchoolSwitcherProps) => {
    if (memberships.length < 2) return null;

    const active = memberships.find(
        (membership) => membership.slug === activeSchoolSlug,
    );

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button
                    variant="outline"
                    icon={ChevronsUpDown}
                    iconPosition="end"
                    className="w-full justify-between sm:w-auto"
                >
                    <span className="truncate">
                        {active?.schoolName ?? 'Wybierz szkołę'}
                    </span>
                </Button>
            </DropdownMenuTrigger>

            <DropdownMenuContent align="start" className="min-w-64">
                <DropdownMenuLabel>Twoje szkoły</DropdownMenuLabel>
                <DropdownMenuSeparator />

                {memberships.map((membership) => {
                    const isActive = membership.slug === activeSchoolSlug;

                    return (
                        <DropdownMenuItem key={membership.uuid} asChild>
                            <Link
                                href={schoolRoutes.dashboard.format({
                                    schoolSlug: membership.slug,
                                })}
                                aria-current={isActive ? 'true' : undefined}
                            >
                                <Check
                                    className={
                                        isActive
                                            ? 'size-4 shrink-0'
                                            : 'size-4 shrink-0 opacity-0'
                                    }
                                    aria-hidden="true"
                                />
                                <span className="flex-1 truncate">
                                    {membership.schoolName}
                                </span>
                                <span className="text-muted-foreground text-xs">
                                    {DATA_SCOPE_LABELS[membership.dataScope]}
                                </span>
                            </Link>
                        </DropdownMenuItem>
                    );
                })}
            </DropdownMenuContent>
        </DropdownMenu>
    );
};
