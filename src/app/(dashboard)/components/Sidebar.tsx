'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { LogoLink } from '@/components/LogoLink';

import { cn } from '@/lib/cn';

import { navItems } from '../lib/constants';

export function Sidebar() {
    const pathname = usePathname();

    return (
        <aside className="bg-sidebar border-sidebar-border hidden min-h-screen w-64 flex-col border-r md:flex">
            {/* Logo */}
            <LogoLink />

            {/* Navigation */}
            <nav className="flex-1 px-3">
                <ul className="space-y-1">
                    {navItems.map((item) => {
                        const isActive = pathname === item.href;

                        return (
                            <li key={item.label}>
                                <Link
                                    href={item.href}
                                    className={cn(
                                        'flex items-center gap-3 rounded-xl px-4 py-3 font-medium transition-all duration-200',
                                        isActive
                                            ? 'bg-sidebar-accent text-sidebar-primary'
                                            : 'text-muted-foreground hover:bg-sidebar-accent/50 hover:text-sidebar-foreground',
                                    )}
                                    aria-current={isActive ? 'page' : undefined}
                                >
                                    <item.icon
                                        className={cn(
                                            'size-5 transition-transform duration-200',
                                            isActive && 'scale-110',
                                        )}
                                    />
                                    <span>{item.label}</span>

                                    {isActive && (
                                        <div className="bg-sidebar-primary ml-auto size-2 rounded-full" />
                                    )}
                                </Link>
                            </li>
                        );
                    })}
                </ul>
            </nav>

            {/* Footer */}
            <div className="bg-sidebar-accent border-border mx-3 mb-4 rounded-xl border p-4">
                <p className="text-sidebar-accent-foreground text-xs font-medium">
                    Potrzebujesz pomocy?
                </p>
                <p className="text-muted-foreground mt-1 text-xs">
                    Skontaktuj się ze swoją szkołą jazdy
                </p>
            </div>
        </aside>
    );
}
