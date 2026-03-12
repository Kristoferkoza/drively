import {
    Banknote,
    GraduationCap,
    Settings2,
    UserCheck,
    Users,
    type LucideIcon,
} from 'lucide-react';

import type { WorkPermissions } from './schemas';

export type PermissionKey = keyof WorkPermissions;

export const getPermissionLabel = (permission: PermissionKey): string => {
    switch (permission) {
        case 'canTeachLessons':
            return 'Prowadzenie zajęć';
        case 'canViewStudents':
            return 'Kursanci';
        case 'canViewStaff':
            return 'Kadra';
        case 'canManageStaff':
            return 'Edycja kadry';
        case 'canViewFinances':
            return 'Finanse';
        case 'canEditSchoolSettings':
            return 'Ustawienia szkoły';
    }
};

export const getPermissionIcon = (permission: PermissionKey): LucideIcon => {
    switch (permission) {
        case 'canTeachLessons':
            return GraduationCap;
        case 'canViewStudents':
            return Users;
        case 'canViewStaff':
            return UserCheck;
        case 'canManageStaff':
            return UserCheck;
        case 'canViewFinances':
            return Banknote;
        case 'canEditSchoolSettings':
            return Settings2;
    }
};

export const hasPermission = (
    permissions: WorkPermissions,
    permission: PermissionKey,
): boolean => {
    switch (permission) {
        case 'canTeachLessons':
            return permissions.canTeachLessons;
        case 'canViewStudents':
            return permissions.canViewStudents;
        case 'canViewStaff':
            return permissions.canViewStaff;
        case 'canManageStaff':
            return permissions.canManageStaff;
        case 'canViewFinances':
            return permissions.canViewFinances;
        case 'canEditSchoolSettings':
            return permissions.canEditSchoolSettings;
    }
};
