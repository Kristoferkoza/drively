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

import {
    hasAnyCapability,
    hasCapability,
    type SchoolPolicy,
} from '@/lib/permissions/capabilities';

// Top-level school-work areas shown in the hub, mirroring the web
// schoolAreaDefinitions. `slug` is the route segment under /szkola/. Each area's
// screens land in the D-G stacks; until then the slug routes to the shared
// "w przygotowaniu" placeholder.
export type SchoolWorkSection = {
    slug: string;
    label: string;
    description: string;
    icon: LucideIcon;
    canAccess: (policy: SchoolPolicy) => boolean;
};

export const SCHOOL_WORK_SECTIONS: SchoolWorkSection[] = [
    {
        slug: 'zajecia',
        label: 'Zajęcia',
        description: 'Kalendarz, jazdy i dokumentacja.',
        icon: CalendarDays,
        canAccess: ({ capabilities }) =>
            hasCapability(capabilities, 'lessons:view'),
    },
    {
        slug: 'kursanci',
        label: 'Kursanci',
        description: 'Lista kursantów, dokumenty i egzaminy.',
        icon: Users,
        canAccess: ({ capabilities }) =>
            hasAnyCapability(capabilities, [
                'students:view',
                'documents:view',
                'exams:view',
            ]),
    },
    {
        slug: 'wiadomosci',
        label: 'Wiadomości',
        description: 'Rozmowy z kursantami.',
        icon: MessageCircle,
        canAccess: ({ capabilities }) =>
            hasCapability(capabilities, 'chat:view'),
    },
    {
        slug: 'kadra',
        label: 'Kadra',
        description: 'Pracownicy i uprawnienia.',
        icon: UserCog,
        canAccess: ({ capabilities }) =>
            hasCapability(capabilities, 'staff:view'),
    },
    {
        slug: 'pojazdy',
        label: 'Pojazdy',
        description: 'Flota i serwis.',
        icon: Car,
        canAccess: ({ capabilities }) =>
            hasCapability(capabilities, 'vehicles:view'),
    },
    {
        slug: 'finanse',
        label: 'Finanse',
        description: 'Płatności, oferta i cennik.',
        icon: Wallet,
        canAccess: ({ capabilities }) =>
            hasAnyCapability(capabilities, ['finances:view', 'pricing:view']),
    },
    {
        slug: 'opinie',
        label: 'Opinie i zdawalność',
        description: 'Oceny szkoły i statystyki.',
        icon: Star,
        canAccess: ({ capabilities }) =>
            hasCapability(capabilities, 'reviews:view'),
    },
    {
        slug: 'ustawienia',
        label: 'Ustawienia szkoły',
        description: 'Dane, godziny i preferencje.',
        icon: Settings,
        canAccess: ({ capabilities }) =>
            hasCapability(capabilities, 'settings:view'),
    },
];

export function getAccessibleSchoolWorkSections(
    policy: SchoolPolicy,
): SchoolWorkSection[] {
    return SCHOOL_WORK_SECTIONS.filter((section) => section.canAccess(policy));
}
