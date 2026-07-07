'use client';

import { useState } from 'react';

import { Menu } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
    Sheet,
    SheetContent,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
} from '@/components/ui/sheet';

import type { PublicSiteNavItem } from './navigation';
import { PublicSiteLink } from './PublicSiteLink';

interface PublicSiteMobileNavProps {
    items: PublicSiteNavItem[];
    label?: string;
}

export const PublicSiteMobileNav = ({
    items,
    label = 'Menu',
}: PublicSiteMobileNavProps) => {
    const [open, setOpen] = useState(false);

    if (items.length === 0) return null;

    return (
        <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
                <Button
                    variant="ghost"
                    size="xs"
                    className="md:hidden"
                    aria-label="Otwórz menu nawigacji"
                    aria-haspopup="dialog"
                >
                    <Menu className="size-5 shrink-0" aria-hidden="true" />
                </Button>
            </SheetTrigger>

            <SheetContent side="right" className="w-72">
                <SheetHeader>
                    <SheetTitle>{label}</SheetTitle>
                </SheetHeader>

                <nav aria-label="Nawigacja mobilna">
                    <ul className="mt-4 flex flex-col gap-1">
                        {items.map(({ href, label }) => (
                            <li key={href}>
                                <PublicSiteLink
                                    href={href}
                                    onClick={() => setOpen(false)}
                                    className="text-muted-foreground hover:text-foreground hover:bg-muted focus-ring block rounded-md px-2 py-2 text-base transition-colors"
                                >
                                    {label}
                                </PublicSiteLink>
                            </li>
                        ))}
                    </ul>
                </nav>
            </SheetContent>
        </Sheet>
    );
};
