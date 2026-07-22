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

import type { SchoolMemberships } from '../../lib/schemas';

interface SchoolSwitcherProps {
    memberships: SchoolMemberships;
    activeSchoolUuid: string;
}

// IDENT-03: someone who works at two schools should not have to walk back out of
// the panel to reach the other one. Which school a page shows is still decided
// by the uuid in its URL and re-checked against the membership on every request
// — this only saves the walk, it does not carry any authority of its own.
//
// One membership means nothing to switch between, so the control stays out of
// the way entirely rather than rendering a menu with a single entry.
export const SchoolSwitcher = ({
    memberships,
    activeSchoolUuid,
}: SchoolSwitcherProps) => {
    if (memberships.length < 2) return null;

    const active = memberships.find(
        (membership) => membership.uuid === activeSchoolUuid,
    );

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button
                    variant="outline"
                    className="w-full justify-between sm:w-auto"
                >
                    <span className="truncate">
                        {active?.schoolName ?? 'Wybierz szkołę'}
                    </span>
                    <ChevronsUpDown
                        className="size-4 shrink-0"
                        aria-hidden="true"
                    />
                </Button>
            </DropdownMenuTrigger>

            <DropdownMenuContent align="start" className="min-w-64">
                <DropdownMenuLabel>Twoje szkoły</DropdownMenuLabel>
                <DropdownMenuSeparator />

                {memberships.map((membership) => {
                    const isActive = membership.uuid === activeSchoolUuid;

                    return (
                        <DropdownMenuItem key={membership.uuid} asChild>
                            <Link
                                href={schoolRoutes.dashboard.format({
                                    schoolUuid: membership.uuid,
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
                                    {membership.roleLabel}
                                </span>
                            </Link>
                        </DropdownMenuItem>
                    );
                })}
            </DropdownMenuContent>
        </DropdownMenu>
    );
};
