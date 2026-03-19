import {
    Banknote,
    Bell,
    CalendarClock,
    Car,
    FileBarChart2,
    FileText,
    GraduationCap,
    HandCoins,
    IdCard,
    MessageSquareText,
    Settings2,
    ShieldCheck,
    Tags,
    UserCheck,
    Users,
    Wallet,
    Wrench,
    type LucideIcon,
} from 'lucide-react';

import { safeGet } from '@/utils/safeGet';

import { PERMISSION_AREAS } from './constants';
import type { WorkPermissions } from './schemas';

export type PermissionKey = keyof WorkPermissions;

interface PermissionMeta {
    label: string;
    icon: LucideIcon;
}

export const PERMISSION_META = {
    // Lessons & instructor workflow
    canTeachLessons: {
        label: 'Prowadzenie zajęć',
        icon: GraduationCap,
    },
    canViewLessons: {
        label: 'Podgląd zajęć',
        icon: CalendarClock,
    },
    canManageLessons: {
        label: 'Zarządzanie zajęciami',
        icon: CalendarClock,
    },
    canManageOwnAvailability: {
        label: 'Własna dostępność',
        icon: CalendarClock,
    },
    canManageAllAvailability: {
        label: 'Dostępność kadry',
        icon: CalendarClock,
    },

    // Students
    canViewStudents: {
        label: 'Kursanci',
        icon: Users,
    },
    canManageStudents: {
        label: 'Edycja kursantów',
        icon: Users,
    },
    canViewStudentDocuments: {
        label: 'Podgląd dokumentów kursantów',
        icon: FileText,
    },
    canManageStudentDocuments: {
        label: 'Zarządzanie dokumentami kursantów',
        icon: FileText,
    },
    canManageStudentEnrollments: {
        label: 'Zapisy kursantów',
        icon: IdCard,
    },

    // Staff
    canViewStaff: {
        label: 'Kadra',
        icon: UserCheck,
    },
    canManageStaff: {
        label: 'Edycja kadry',
        icon: UserCheck,
    },
    canManageStaffPermissions: {
        label: 'Uprawnienia kadry',
        icon: ShieldCheck,
    },

    // Vehicles
    canViewVehicles: {
        label: 'Pojazdy',
        icon: Car,
    },
    canManageVehicles: {
        label: 'Zarządzanie pojazdami',
        icon: Car,
    },

    // Announcements & internal communication
    canViewAnnouncements: {
        label: 'Ogłoszenia',
        icon: Bell,
    },
    canManageAnnouncements: {
        label: 'Zarządzanie ogłoszeniami',
        icon: Bell,
    },

    // Pricing & course offer
    canViewPricing: {
        label: 'Cennik',
        icon: Tags,
    },
    canManagePricing: {
        label: 'Edycja cennika',
        icon: Tags,
    },
    canManageCourseCatalog: {
        label: 'Katalog kursów',
        icon: GraduationCap,
    },

    // Reviews & quality metrics
    canViewReviews: {
        label: 'Opinie i oceny',
        icon: MessageSquareText,
    },
    canManageReviews: {
        label: 'Zarządzanie opiniami',
        icon: MessageSquareText,
    },

    // Reports & analytics
    canViewReports: {
        label: 'Raporty',
        icon: FileBarChart2,
    },
    canExportReports: {
        label: 'Eksport raportów',
        icon: FileBarChart2,
    },

    // Finances
    canViewFinances: {
        label: 'Finanse',
        icon: Banknote,
    },
    canManageFinances: {
        label: 'Zarządzanie finansami',
        icon: HandCoins,
    },
    canViewOwnSettlements: {
        label: 'Własne rozliczenia',
        icon: Wallet,
    },

    // School configuration
    canViewSchoolSettings: {
        label: 'Podgląd ustawień szkoły',
        icon: Settings2,
    },
    canEditSchoolSettings: {
        label: 'Ustawienia szkoły',
        icon: Wrench,
    },
} satisfies Record<PermissionKey, PermissionMeta>;

export const getPermissionLabel = (permission: PermissionKey): string => {
    const permissionInfo = safeGet(PERMISSION_META, permission);
    if (!permissionInfo) throw new Error('PERMISSION INFO NOT FOUND');
    return permissionInfo.label;
};

export const getPermissionIcon = (permission: PermissionKey): LucideIcon => {
    const permissionInfo = safeGet(PERMISSION_META, permission);
    if (!permissionInfo) throw new Error('PERMISSION INFO NOT FOUND'); // should never happen
    return permissionInfo.icon;
};

export const hasPermission = (
    permissions: WorkPermissions,
    permission: PermissionKey,
): boolean => {
    const permissionValue = safeGet(permissions, permission);
    if (typeof permissionValue !== 'boolean') {
        throw new Error('PERMISSION VALUE NOT FOUND'); // should never happen
    }

    return permissionValue;
};

export const getEnabledPermissionAreas = (permissions: WorkPermissions) => {
    return PERMISSION_AREAS.filter((area) => area.enabled(permissions));
};

export const getMembershipAccessLabel = (
    permissions: WorkPermissions,
): string => {
    const isFullAccess =
        permissions.canManageStaff &&
        permissions.canManageStaffPermissions &&
        permissions.canManageFinances &&
        permissions.canEditSchoolSettings &&
        permissions.canManageLessons;

    if (isFullAccess) return 'Pełny dostęp';

    const isManager =
        permissions.canManageStaff ||
        permissions.canManageFinances ||
        permissions.canEditSchoolSettings;

    if (isManager) return 'Manager';

    const isOffice =
        permissions.canManageStudents ||
        permissions.canManageLessons ||
        permissions.canManageStudentEnrollments;

    if (isOffice) return 'Biuro';

    const isInstructor =
        permissions.canTeachLessons || permissions.canManageOwnAvailability;

    if (isInstructor) return 'Instruktor';

    return 'Dostęp niestandardowy';
};
