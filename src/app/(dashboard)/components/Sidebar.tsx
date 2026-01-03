'use client';

import { usePathname } from 'next/navigation';

import { LogoLink } from '@/components/LogoLink';

import { bottomNavItems, getSidebarNavItems } from '../lib/constants';
import { SidebarItem } from './SidebarItem';

export const Sidebar = () => {
    const pathname = usePathname();
    const navItems = getSidebarNavItems('student'); // Replace 'student' with the actual user type

    return (
        <aside className="hidden min-h-screen w-64 flex-col gap-6 border-r border-gray-200 bg-white p-6 md:flex">
            {/* Logo */}
            <LogoLink />
            {/* Navigation */}
            <nav className="flex flex-1 flex-col justify-between">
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

                <ul className="space-y-2">
                    {bottomNavItems.map(({ href, label, icon: Icon }) => {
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
