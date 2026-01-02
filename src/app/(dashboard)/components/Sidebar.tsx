'use client';

import { usePathname } from 'next/navigation';

import { LogoLink } from '@/components/LogoLink';

import { getNavItems } from '../lib/constants';
import { SidebarItem } from './SidebarItem';

export function Sidebar() {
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

            {/* Footer */}
            <div className="m-4 space-y-2 rounded-md border border-gray-200 bg-gray-100 p-4">
                <p className="text-sm font-bold text-blue-600">
                    Potrzebujesz pomocy?
                </p>
                <p className="text-xs text-gray-600">
                    Skontaktuj się ze swoją szkołą jazdy
                </p>
            </div>
        </aside>
    );
}
