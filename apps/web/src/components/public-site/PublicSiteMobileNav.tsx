'use client';

import { useState } from 'react';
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

import { cn } from '@/lib/cn';

import { PublicSiteLink } from './PublicSiteLink';
import type { PublicSiteNavItem } from './navigation';
import { isCurrentPublicRoute } from './navigation';

/**
 * The public navigation for widths that cannot show it in a row.
 *
 * Until now it simply disappeared below the breakpoint and nothing replaced
 * it, so on a tablet and on every phone the four sections of the site were
 * unreachable from the header.
 */
export const PublicSiteMobileNav = ({
    items,
    navLabel,
}: {
    items: PublicSiteNavItem[];
    navLabel: string;
}) => {
    const [open, setOpen] = useState(false);
    const pathname = usePathname();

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
                    {/* Not `navLabel`: that one names the region for a screen
                        reader and says things like "Nawigacja landing page",
                        which is an implementation name and never belongs in
                        visible copy (DESIGN.md §9). */}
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
            </SheetContent>
        </Sheet>
    );
};
