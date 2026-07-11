import {
    CalendarDays,
    Car,
    MessageCircle,
    Settings,
    Star,
    UserCog,
    Users,
    Wallet,
    type LucideIcon,
} from 'lucide-react-native';

import { canAccessSchoolSection } from '@/lib/permissions/sections';
import { type WorkPermissions } from '@/lib/permissions/workPermissions';

// Top-level school-work areas shown in the hub, mirroring the web
// schoolAreaDefinitions. `slug` is the route segment under /szkola/. Each area's
// screens land in the D-G stacks; until then the slug routes to the shared
// "w przygotowaniu" placeholder.
export type SchoolWorkSection = {
    slug: string;
    label: string;
    description: string;
    icon: LucideIcon;
    canAccess: (permissions: WorkPermissions) => boolean;
};

export const SCHOOL_WORK_SECTIONS: SchoolWorkSection[] = [
    {
        slug: 'zajecia',
        label: 'Zajęcia',
        description: 'Kalendarz, jazdy i dokumentacja.',
        icon: CalendarDays,
        canAccess: (p) => canAccessSchoolSection(p, 'lessons'),
    },
    {
        slug: 'kursanci',
        label: 'Kursanci',
        description: 'Lista kursantów, dokumenty i egzaminy.',
        icon: Users,
        canAccess: (p) =>
            canAccessSchoolSection(p, 'students') ||
            canAccessSchoolSection(p, 'documents') ||
            canAccessSchoolSection(p, 'exams'),
    },
    {
        slug: 'wiadomosci',
        label: 'Wiadomości',
        description: 'Rozmowy z kursantami.',
        icon: MessageCircle,
        // No section key for messages; direct mirror of the web
        // canAccessMessagesArea (manage-students or teaches-lessons).
        canAccess: (p) =>
            p.canManageStudents === true || p.canTeachLessons === true,
    },
    {
        slug: 'kadra',
        label: 'Kadra',
        description: 'Pracownicy i uprawnienia.',
        icon: UserCog,
        canAccess: (p) => canAccessSchoolSection(p, 'staff'),
    },
    {
        slug: 'pojazdy',
        label: 'Pojazdy',
        description: 'Flota i serwis.',
        icon: Car,
        canAccess: (p) => canAccessSchoolSection(p, 'vehicles'),
    },
    {
        slug: 'finanse',
        label: 'Finanse',
        description: 'Płatności, oferta i cennik.',
        icon: Wallet,
        canAccess: (p) =>
            canAccessSchoolSection(p, 'finances') ||
            canAccessSchoolSection(p, 'pricing'),
    },
    {
        slug: 'opinie',
        label: 'Opinie i zdawalność',
        description: 'Oceny szkoły i statystyki.',
        icon: Star,
        canAccess: (p) => canAccessSchoolSection(p, 'reviews'),
    },
    {
        slug: 'ustawienia',
        label: 'Ustawienia szkoły',
        description: 'Dane, godziny i preferencje.',
        icon: Settings,
        canAccess: (p) => canAccessSchoolSection(p, 'settings'),
    },
];

export function getAccessibleSchoolWorkSections(
    permissions: WorkPermissions,
): SchoolWorkSection[] {
    return SCHOOL_WORK_SECTIONS.filter((section) =>
        section.canAccess(permissions),
    );
}
