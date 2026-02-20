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

import type { WorkPermissions } from '../lib/schemas';

type PermissionKey = keyof WorkPermissions;

const permissionMeta: Record<
    PermissionKey,
    { icon: LucideIcon; label: string }
> = {
    canTeachLessons: { icon: GraduationCap, label: 'Prowadzenie zajęć' },
    canViewStudents: { icon: Users, label: 'Kursanci' },
    canViewStaff: { icon: UserCheck, label: 'Kadra' },
    canApproveStaff: { icon: UserCheck, label: 'Akceptacja kadry' },
    canViewFinances: { icon: Banknote, label: 'Finanse' },
    canEditSchoolSettings: { icon: Settings2, label: 'Ustawienia szkoły' },
};

export const PermissionBadges = ({
    permissions,
    className,
}: {
    permissions: WorkPermissions;
    className?: string;
}) => {
    const enabledKeys = (Object.keys(permissionMeta) as PermissionKey[]).filter(
        (key) => safeGet(permissions, key) === true,
    );

    if (enabledKeys.length === 0) return null;

    return (
        <div className={cn('flex flex-wrap gap-2', className)}>
            {enabledKeys.map((key) => {
                const meta = safeGet(permissionMeta, key);
                if (!meta) return null;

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
