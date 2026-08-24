'use client';

import { usePathname } from 'next/navigation';

import { cn } from '@/lib/cn';

import { PublicSiteLink } from './PublicSiteLink';
import type { PublicSiteNavItem } from './navigation';

// Mirrors (dashboard)/lib/utils.ts's isRouteActive: exact match, or a real
// path segment below it, never a bare string prefix that would also match
// e.g. `/egzamin-teoretyczny` for `/egzamin`.
const isCurrent = (pathname: string, prefix: string) =>
    pathname === prefix || pathname.startsWith(`${prefix}/`);

/**
 * QA-DESIGN-052: the public nav marked nothing as current on any of its ten
 * driver-zone routes. Split out of PublicSiteNavbar (a server component) so
 * only this list needs the client boundary usePathname() requires.
 */
export const PublicSiteNavItems = ({
    items,
    navLabel,
}: {
    items: PublicSiteNavItem[];
    navLabel: string;
}) => {
    const pathname = usePathname();

    return (
        <nav className="hidden lg:block" aria-label={navLabel}>
            <ul className="flex items-center gap-7 lg:gap-9">
                {items.map(({ href, label, activePrefix }) => {
                    const current = isCurrent(pathname, activePrefix ?? href);

                    return (
                        <li key={href}>
                            <PublicSiteLink
                                href={href}
                                aria-current={current ? 'page' : undefined}
                                className={cn(
                                    'group focus-visible:focus-ring relative rounded-md px-1 py-1 text-sm transition-colors',
                                    current
                                        ? 'text-foreground font-bold'
                                        : 'text-muted-foreground hover:text-foreground',
                                )}
                            >
                                {label}
                                <span
                                    aria-hidden="true"
                                    className={cn(
                                        'absolute inset-x-1 -bottom-0.5 h-px origin-left bg-blue-600 transition-transform duration-200 ease-out',
                                        current
                                            ? 'scale-x-100'
                                            : 'scale-x-0 group-hover:scale-x-100',
                                    )}
                                />
                            </PublicSiteLink>
                        </li>
                    );
                })}
            </ul>
        </nav>
    );
};
