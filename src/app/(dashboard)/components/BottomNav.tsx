'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { cn } from '@/lib/cn';
import { navItems } from '../lib/constants';

export function BottomNav() {
    const pathname = usePathname();

    return (
        <nav className="fixed right-0 bottom-0 left-0 z-50 md:hidden">
            <div className="bg-nav-background border-border border-t shadow-lg">
                <div className="flex items-center justify-around p-2">
                    {navItems.map((item) => {
                        const isActive = pathname === item.href;

                        return (
                            <Link
                                key={item.label}
                                href={item.href}
                                className={cn(
                                    'flex flex-col items-center gap-0.5 rounded-xl px-3 py-2 transition-all duration-200',
                                    isActive
                                        ? 'bg-nav-active-bg text-nav-active'
                                        : 'text-nav-foreground hover:text-foreground hover:bg-accent',
                                )}
                                aria-current={isActive ? 'page' : undefined}
                            >
                                <item.icon
                                    className={cn(
                                        'size-5 transition-transform duration-200',
                                        isActive && 'scale-110',
                                    )}
                                />
                                <span className="text-xs font-medium">
                                    {item.label}
                                </span>
                            </Link>
                        );
                    })}
                </div>
            </div>

            {/* Safe area spacer for iOS */}
            <div className="h-safe-area-inset-bottom bg-nav-background" />
        </nav>
    );
}
