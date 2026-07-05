'use client';

import { useState } from 'react';

import { Menu } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { LanguageSwitcher } from '@/components/i18n/LanguageSwitcher';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import {
    Sheet,
    SheetContent,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
} from '@/components/ui/sheet';

interface LandingMobileNavItem {
    href: string;
    text: string;
}

export const LandingMobileNav = ({
    items,
}: {
    items: LandingMobileNavItem[];
}) => {
    const t = useTranslations('landing.nav');
    const [open, setOpen] = useState(false);

    return (
        <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
                <Button
                    variant="ghost"
                    size="xs"
                    className="md:hidden"
                    aria-label={t('openMenu')}
                    aria-haspopup="dialog"
                >
                    <Menu className="size-5 shrink-0" aria-hidden="true" />
                </Button>
            </SheetTrigger>

            <SheetContent side="right" className="w-72">
                <SheetHeader>
                    <SheetTitle>{t('menuLabel')}</SheetTitle>
                </SheetHeader>

                <nav aria-label={t('ariaLabel')}>
                    <ul className="mt-4 flex flex-col gap-1">
                        {items.map(({ href, text }) => (
                            <li key={href}>
                                <a
                                    href={href}
                                    onClick={() => setOpen(false)}
                                    className="text-muted-foreground hover:text-foreground hover:bg-muted focus-ring block rounded-md px-2 py-2 text-base transition-colors"
                                >
                                    {text}
                                </a>
                            </li>
                        ))}
                    </ul>
                </nav>

                <Separator className="mt-4" />

                <div className="mt-4">
                    <LanguageSwitcher />
                </div>
            </SheetContent>
        </Sheet>
    );
};
