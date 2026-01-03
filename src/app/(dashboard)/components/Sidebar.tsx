'use client';

import { usePathname } from 'next/navigation';

import { LogoLink } from '@/components/LogoLink';

import { getNavItems } from '../lib/constants';
import { SidebarItem } from './SidebarItem';

export const Sidebar = () => {
    const pathname = usePathname();
    const navItems = getNavItems('student'); // Replace 'student' with the actual user type

    return (
        <aside className="hidden min-h-screen w-64 flex-col border-r border-gray-200 bg-white md:flex">
            {/* Logo */}
            <LogoLink />
            {/* Navigation */}
            <nav className="flex-1 px-4">
                <ul className="space-y-2">
                    {navItems.map(({ href, label, icon: Icon }) => {
                        const isActive = pathname.startsWith(href);

                        return (
                            <SidebarItem
                                key={href}
                                label={label}
                                href={href}
                                icon={Icon}
                                isActive={isActive}
                            />
                        );
                    })}
                </ul>
            </nav>
        </aside>
    );
};
