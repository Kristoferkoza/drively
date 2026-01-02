import { BookOpen, Car, Home, TrendingUp, User } from 'lucide-react';

interface NavItem {
    icon: React.ElementType;
    label: string;
    href: string;
}

export const navItems: NavItem[] = [
    { icon: Home, label: 'Dashboard', href: '/' },
    { icon: BookOpen, label: 'Teoria', href: '/theory' },
    { icon: Car, label: 'Jazdy', href: '/drives' },
    { icon: TrendingUp, label: 'Postępy', href: '/progress' },
    { icon: User, label: 'Profil', href: '/profile' },
];
