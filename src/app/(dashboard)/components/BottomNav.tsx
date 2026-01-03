'use client';

import { usePathname } from 'next/navigation';

import { BottomNavItem } from './BottomNavItem';
import { getMobileNavItems } from '../lib/constants';

export const BottomNav = () => {
    const pathname = usePathname();
    const navItems = getMobileNavItems('student'); // Replace 'student' with the actual user type

    return (
        <nav className="fixed right-0 bottom-0 left-0 z-50 md:hidden">
            <div className="border-t border-gray-200 bg-white shadow-lg">
                <div className="flex items-center justify-around p-2">
                    {navItems.map(({ href, label, icon: Icon }) => {
                        const isActive = pathname.startsWith(href);

                        return (
                            <BottomNavItem
                                key={href}
                                label={label}
                                href={href}
                                icon={Icon}
                                isActive={isActive}
                            />
                        );
                    })}
                </div>
            </div>

            {/* Safe area spacer for iOS */}
            <div className="h-safe-area-inset-bottom bg-white" />
        </nav>
    );
};
