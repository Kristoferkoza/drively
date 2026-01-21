import { Bell, BookOpen, Home, Search, User } from 'lucide-react';

import type { UserType } from '@/lib/profile/schemas';

interface NavItem {
    icon: React.ComponentType<{ className?: string }>;
    label: string;
    href: string;
    roles: UserType[];
}

export const bottomNavItems: NavItem[] = [
    {
        icon: Bell,
        label: 'Powiadomienia',
        href: '/powiadomienia',
        roles: ['student', 'instructor', 'school_manager', 'admin'],
    },
    {
        icon: User,
        label: 'Profil',
        href: '/profil',
        roles: ['student', 'instructor', 'school_manager', 'admin'],
    },
];

const homeItem: NavItem = {
    icon: Home,
    label: 'Strona główna',
    href: '/strona-glowna',
    roles: ['student', 'instructor', 'school_manager', 'admin'],
};

const theoryItem: NavItem = {
    icon: BookOpen,
    label: 'Nauka teorii',
    href: '/teoria',
    roles: ['student'],
};

const schoolSearchItem: NavItem = {
    icon: Search,
    label: 'Wyszukiwarka',
    href: '/wyszukiwarka/wybierz-kategorie',
    roles: ['student'],
};

const desktopNavItems: NavItem[] = [homeItem, theoryItem, schoolSearchItem];

const mobileNavItems: NavItem[] = [
    homeItem,
    theoryItem,
    schoolSearchItem,
    ...bottomNavItems,
];

export const getSidebarNavItems = (userType: UserType) => {
    return desktopNavItems.filter((item) => item.roles.includes(userType));
};

export const getMobileNavItems = (userType: UserType) => {
    return mobileNavItems.filter((item) => item.roles.includes(userType));
};
