'use client';

import { usePathname } from 'next/navigation';

import { LogoLink } from '@/components/LogoLink';

import { navItems } from '../lib/constants';
import { SidebarItem } from './SidebarItem';

export function Sidebar() {
    const pathname = usePathname();

    return (
        <aside className="bg-sidebar border-sidebar-border hidden min-h-screen w-64 flex-col border-r md:flex">
            {/* Logo */}
            <LogoLink />

            {/* Navigation */}
            <nav className="flex-1 px-3">
                <ul className="space-y-1">
                    {navItems.map(({ href, label, icon: Icon }) => {
                        const isActive = pathname === href;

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
