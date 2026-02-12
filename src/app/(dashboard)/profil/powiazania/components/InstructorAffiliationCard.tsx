'use client';

import { Building2, User } from 'lucide-react';

import { BgIcon } from '@/components/BgIcon';

import { cn } from '@/lib/cn';
import { formatDateTime } from '@/utils/date';

import { permissionLabels } from '../lib/constants';
import type { InstructorAffiliation } from '../lib/schemas';
import { PermissionPill } from './PermissionPill';

interface InstructorAffiliationCardProps {
    affiliation: InstructorAffiliation;
}

export const InstructorAffiliationCard = ({
    affiliation: aff,
}: InstructorAffiliationCardProps) => {
    const nextLessonLabel = aff.nextLessonAt
        ? formatDateTime(aff.nextLessonAt)
        : '—';

    return (
        <div
            className={cn(
                'rounded-lg border p-4',
                'bg-card text-foreground border-border',
                'flex items-start gap-4',
            )}
        >
            <BgIcon icon={Building2} color="purple" size="xl" />

            <div className="min-w-0 flex-1 space-y-2">
                <div className="min-w-0">
                    <p className="truncate font-bold">{aff.school.name}</p>
                    <p className="text-muted-foreground text-sm">
                        {aff.school.address}, {aff.school.city}
                    </p>
                </div>

                <div className="grid gap-2 sm:grid-cols-2">
                    <div className="bg-muted/50 rounded-lg p-3">
                        <p className="text-muted-foreground text-xs">
                            Kategorie
                        </p>
                        <p className="mt-1 text-sm font-bold">
                            {aff.categories.join(', ')}
                        </p>
                    </div>

                    <div className="bg-muted/50 rounded-lg p-3">
                        <p className="text-muted-foreground text-xs">
                            Najbliższe zajęcia
                        </p>
                        <p className="mt-1 text-sm font-bold">
                            {nextLessonLabel}
                        </p>
                    </div>

                    {typeof aff.activeStudentsCount === 'number' ? (
                        <div className="bg-muted/50 rounded-lg p-3 sm:col-span-2">
                            <p className="text-muted-foreground text-xs">
                                Kursanci (aktywni)
                            </p>
                            <p className="mt-1 text-sm font-bold">
                                {aff.activeStudentsCount}
                            </p>
                        </div>
                    ) : null}
                </div>

                {aff.permissions.length > 0 ? (
                    <div className="bg-muted/50 rounded-lg p-3">
                        <p className="text-muted-foreground text-xs">
                            Uprawnienia
                        </p>

                        <div className="mt-2 flex flex-wrap gap-2">
                            {aff.permissions.map((p) => (
                                <PermissionPill
                                    key={p}
                                    icon={User}
                                    label={permissionLabels[p]}
                                />
                            ))}
                        </div>
                    </div>
                ) : null}
            </div>
        </div>
    );
};
