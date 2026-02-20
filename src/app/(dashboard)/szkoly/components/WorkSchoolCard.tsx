import Link from 'next/link';

import { Building2, ChevronRight } from 'lucide-react';

import { BgIcon } from '@/components/BgIcon';

import { cn } from '@/lib/cn';

import type { SchoolMembership } from '../lib/schemas';
import { PermissionBadges } from './PermissionBadges';

export const WorkSchoolCard = ({
    membership,
}: {
    membership: SchoolMembership;
}) => {
    return (
        <li>
            <Link
                href={`/szkoly/${membership.uuid}`}
                className={cn(
                    'group border-border bg-card block w-full rounded-2xl border p-5 text-left',
                    'hover:border-primary/60 transition-all duration-200 hover:shadow-md',
                    'focus-ring',
                )}
                aria-label={`Wybierz szkołę: ${membership.schoolName}`}
            >
                <div className="flex items-center gap-4">
                    <BgIcon size="xl" icon={Building2} />

                    <div className="space-y-2 w-full">
                        <div className="flex items-start justify-between gap-4">
                            <div>
                                <h3 className="text-lg group-hover:text-primary font-bold">
                                    {membership.schoolName}
                                </h3>
                                <p className="text-muted-foreground text-sm">
                                    {membership.city}
                                </p>
                            </div>

                            <ChevronRight
                                className="text-muted-foreground group-hover:text-primary size-5 shrink-0 transition-all group-hover:translate-x-1"
                                aria-hidden="true"
                            />
                        </div>

                        <PermissionBadges
                            permissions={membership.permissions}
                        />
                    </div>
                </div>
            </Link>
        </li>
    );
};
