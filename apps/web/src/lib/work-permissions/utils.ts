import {
    Banknote,
    Bell,
    CalendarCheck,
    CalendarClock,
    Car,
    FileBarChart2,
    FileText,
    GraduationCap,
    HandCoins,
    MessageSquareText,
    Settings2,
    ShieldCheck,
    Tags,
    UserCheck,
    Users,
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
    canViewLessonDocumentation: {
        label: 'Podgląd dokumentacji lekcji',
        icon: FileText,
    },
    canEditLessonDocumentation: {
        label: 'Edycja dokumentacji lekcji',
        icon: FileText,
    },
    canSignLessonDocumentation: {
        label: 'Podpisywanie dokumentacji lekcji',
        icon: ShieldCheck,
    },
    canViewTeachingNotes: {
        label: 'Podgląd notatek instruktorskich',
        icon: FileText,
    },
    canEditTeachingNotes: {
        label: 'Edycja notatek instruktorskich',
        icon: FileText,
    },
    canExportLessonDocumentation: {
        label: 'Eksport dokumentacji lekcji',
        icon: FileText,
    },
    canViewLessonDocumentationAuditLog: {
        label: 'Historia zmian dokumentacji lekcji',
        icon: ShieldCheck,
    },
    canCorrectLessonDocumentation: {
        label: 'Korekty dokumentacji lekcji',
        icon: FileText,
    },
    canManageAvailability: {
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
    canViewDocuments: {
        label: 'Dokumenty kursantów',
        icon: FileText,
    },
    canManageDocuments: {
        label: 'Edycja dokumentów kursantów',
        icon: FileText,
    },
    canViewExams: {
        label: 'Egzaminy kursantów',
        icon: CalendarCheck,
    },
    canManageExams: {
        label: 'Edycja egzaminów kursantów',
        icon: CalendarCheck,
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
        label: 'Opinie i zdawalność',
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
    if (!permissionInfo) throw new Error('PERMISSION INFO NOT FOUND'); // should never happen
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
        permissions.canManageDocuments ||
        permissions.canManageLessons;

    if (isOffice) return 'Biuro';

    const isInstructor = permissions.canTeachLessons;

    if (isInstructor) return 'Instruktor';

    return 'Dostęp niestandardowy';
};
