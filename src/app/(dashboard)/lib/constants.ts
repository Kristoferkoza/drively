import { BookOpen, Car, Home, Search, TrendingUp, User } from 'lucide-react';

import type { UserType } from '@/lib/profile/schemas';

interface NavItem {
    icon: React.ComponentType<{ className?: string }>;
    label: string;
    href: string;
    roles: UserType[];
}

const navItems: NavItem[] = [
    {
        icon: Home,
        label: 'Strona główna',
        href: '/strona-glowna',
        roles: ['student', 'instructor', 'school', 'admin'],
    },
    {
        icon: BookOpen,
        label: 'Nauka teorii',
        href: '/teoria',
        roles: ['student'],
    },
    {
        icon: Search,
        label: 'Szkoły jazdy',
        href: '/szkoly-jazdy',
        roles: ['student'],
    },
    {
        icon: Car,
        label: 'Jazdy',
        href: '/jazdy',
        roles: ['student', 'instructor'],
    },
    {
        icon: TrendingUp,
        label: 'Postępy',
        href: '/postep',
        roles: ['student'],
    },
    {
        icon: User,
        label: 'Profil',
        href: '/profil',
        roles: ['student', 'instructor', 'school', 'admin'],
    },
];

export const getNavItems = (userType: UserType) => {
    return navItems.filter((item) => item.roles.includes(userType));
}
