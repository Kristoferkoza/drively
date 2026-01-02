import { BookOpen, Car, Home, TrendingUp, User } from 'lucide-react';

interface NavItem {
    icon: React.ComponentType<{ className?: string }>;
    label: string;
    href: string;
}

export const navItems: NavItem[] = [
    { icon: Home, label: 'Dashboard', href: '/strona-glowna' },
    { icon: BookOpen, label: 'Teoria', href: '/teoria' },
    { icon: Car, label: 'Jazdy', href: '/jazdy' },
    { icon: TrendingUp, label: 'Postępy', href: '/postep' },
    { icon: User, label: 'Profil', href: '/profil' },
];
