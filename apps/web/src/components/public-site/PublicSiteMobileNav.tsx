'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { Menu } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
    Sheet,
    SheetContent,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
} from '@/components/ui/sheet';

import { useIsClient } from '@/hooks/use-is-client';
import { hasSessionFlag } from '@/lib/auth/cookies';
import { cn } from '@/lib/cn';
import { authRoutes } from '@/lib/routes';

import { PublicSiteLink } from './PublicSiteLink';
import type { PublicSiteNavItem } from './navigation';
import { isCurrentPublicRoute } from './navigation';

export const PublicSiteMobileNav = ({
    items,
    navLabel,
}: {
    items: PublicSiteNavItem[];
    navLabel: string;
}) => {
    const [open, setOpen] = useState(false);
    const pathname = usePathname();
    const isClient = useIsClient();
    const signedIn = isClient && hasSessionFlag(document.cookie);

    return (
        <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
                <Button
                    variant="ghost"
                    size="circle"
                    icon={Menu}
                    // Not `navLabel`: the drawer's own <nav> carries that, and
                    // a control named the same as the region it opens reads as
                    // a duplicate to a screen reader.
                    aria-label="Otwórz menu"
                    className="menu:hidden shrink-0"
                />
            </SheetTrigger>

            <SheetContent side="right" className="w-72">
                <SheetHeader>
                    {/* Not `navLabel`: that names the region for a screen reader
                        and never belongs in visible copy (DESIGN.md §9). */}
                    <SheetTitle>Menu</SheetTitle>
                </SheetHeader>

                <nav aria-label={navLabel} className="mt-4">
                    <ul className="flex flex-col">
                        {items.map(({ href, label, activePrefix }) => {
                            const current = isCurrentPublicRoute(
                                pathname,
                                activePrefix ?? href,
                            );

                            return (
                                <li key={href}>
                                    <PublicSiteLink
                                        href={href}
                                        onClick={() => setOpen(false)}
                                        aria-current={
                                            current ? 'page' : undefined
                                        }
                                        className={cn(
                                            'focus-visible:focus-ring border-border block rounded-md border-b px-2 py-3 transition-colors',
                                            current
                                                ? 'text-foreground font-bold'
                                                : 'text-muted-foreground hover:text-foreground',
                                        )}
                                    >
                                        {label}
                                    </PublicSiteLink>
                                </li>
                            );
                        })}
                    </ul>
                </nav>

                {!signedIn && (
                    // Below sm the header has no room for a login button beside
                    // the register one (at 360px its right group already ends at
                    // the padding), so the drawer carries it.
                    <Button
                        asChild
                        variant="outline"
                        className="mt-6 w-full sm:hidden"
                    >
                        <Link
                            href={authRoutes.login.format()}
                            onClick={() => setOpen(false)}
                        >
                            Zaloguj się
                        </Link>
                    </Button>
                )}
            </SheetContent>
        </Sheet>
    );
};
