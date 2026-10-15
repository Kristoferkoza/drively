import Link from 'next/link';

import { Building2, ChevronRight } from 'lucide-react';

import { BgIcon } from '@/components/BgIcon';
import { Heading } from '@/components/Heading';
import { SchoolMembershipAccess } from '@/components/work-permissions/SchoolMembershipAccess';

import { cn } from '@/lib/cn';
import { schoolRoutes } from '@/lib/routes';
import { DATA_SCOPE_LABELS } from '@/lib/work-permissions';

import type { SchoolMembership } from '../lib/schemas';

export const WorkSchoolCard = ({
    membership,
}: {
    membership: SchoolMembership;
}) => (
    <li>
        <Link
            href={schoolRoutes.dashboard.format({
                schoolSlug: membership.slug,
            })}
            className={cn(
                'group border-border bg-card block w-full rounded-lg border p-5 text-left',
                'hover:border-primary/60 transition-all duration-200',
                'focus-visible:focus-ring',
            )}
            aria-label={`Wybierz szkołę: ${membership.schoolName}`}
        >
            <div className="flex items-center gap-4">
                <BgIcon size="xl" icon={Building2} />

                <div className="w-full space-y-2">
                    <div className="flex items-start justify-between gap-4">
                        <div>
                            <Heading
                                level={3}
                                size="md"
                                className="group-hover:text-primary-text"
                            >
                                {membership.schoolName}
                            </Heading>
                            <p className="text-muted-foreground text-sm">
                                {membership.city}
                            </p>
                        </div>

                        <ChevronRight
                            className="text-muted-foreground group-hover:text-primary-text size-5 shrink-0 transition-all group-hover:translate-x-1"
                            aria-hidden="true"
                        />
                    </div>

                    <SchoolMembershipAccess
                        roleLabel={DATA_SCOPE_LABELS[membership.dataScope]}
                        permissions={membership.permissions}
                    />
                </div>
            </div>
        </Link>
    </li>
);
