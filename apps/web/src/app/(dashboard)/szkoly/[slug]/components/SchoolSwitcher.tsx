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

import type { DashboardNavState } from '../../../lib/schemas';

interface SchoolSwitcherProps {
    // The nav state's own list, not the fuller membership one: this control
    // needs a name, a slug and the reach label, and the nav state is already
    // fetched for the layout above. Asking for the membership list here meant a
    // panel route pulled the same schools from two endpoints.
    memberships: DashboardNavState['schools'];
    activeSchoolSlug: string;
}

// Which school a page shows is still decided by the slug and re-checked against
// the membership on every request; this only saves the walk out of the panel. One
// membership means nothing to switch between, so the control stays away entirely.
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
                        {active?.name ?? 'Wybierz szkołę'}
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
                                    {membership.name}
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
