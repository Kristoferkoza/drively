'use client';

import { usePathname } from 'next/navigation';

import { navItems } from '../lib/constants';
import { BottomNavItem } from './BottomNavItem';

export function BottomNav() {
    const pathname = usePathname();

    return (
        <nav className="fixed right-0 bottom-0 left-0 z-50 md:hidden">
            <div className="bg-nav-background border-border border-t shadow-lg">
                <div className="flex items-center justify-around p-2">
                    {navItems.map(({ href, label, icon: Icon }) => {
                        const isActive = pathname === href;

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
            <div className="h-safe-area-inset-bottom bg-nav-background" />
        </nav>
    );
}
