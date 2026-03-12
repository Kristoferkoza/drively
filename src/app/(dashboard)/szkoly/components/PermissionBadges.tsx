import * as React from 'react';

import {
    Banknote,
    GraduationCap,
    Settings2,
    UserCheck,
    Users,
    type LucideIcon,
} from 'lucide-react';

import { Badge } from '@/components/ui/badge';

import { cn } from '@/lib/cn';
import { safeGet } from '@/utils/safeGet';
import type { WorkPermissions } from '@/lib/work-permissions/schemas';

type PermissionKey = keyof WorkPermissions;

const PERMISSIONS = [
    ['canTeachLessons', { icon: GraduationCap, label: 'Prowadzenie zajęć' }],
    ['canViewStudents', { icon: Users, label: 'Kursanci' }],
    ['canViewStaff', { icon: UserCheck, label: 'Kadra' }],
    ['canManageStaff', { icon: UserCheck, label: 'Edycja kadry' }],
    ['canViewFinances', { icon: Banknote, label: 'Finanse' }],
    ['canEditSchoolSettings', { icon: Settings2, label: 'Ustawienia szkoły' }],
] as const satisfies ReadonlyArray<
    readonly [PermissionKey, { icon: LucideIcon; label: string }]
>;

export const PermissionBadges = ({
    permissions,
    className,
}: {
    permissions: WorkPermissions;
    className?: string;
}) => {
    const enabled = PERMISSIONS.filter(
        ([key]) => safeGet(permissions, key) === true,
    );

    if (enabled.length === 0) return null;

    return (
        <div className={cn('flex flex-wrap gap-2', className)}>
            {enabled.map(([key, meta]) => {
                const Icon = meta.icon;

                return (
                    <Badge
                        key={key}
                        title={meta.label}
                    >
                        <Icon className="size-3 shrink-0" aria-hidden="true" />
                        <span>{meta.label}</span>
                    </Badge>
                );
            })}
        </div>
    );
};
