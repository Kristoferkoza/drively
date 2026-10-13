'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { LayoutDashboard } from 'lucide-react';

import { Button } from '@/components/ui/button';

import { useIsClient } from '@/hooks/use-is-client';
import { hasSessionFlag } from '@/lib/auth/cookies';
import { authRoutes, dashboardRoutes, publicRoutes } from '@/lib/routes';

type PublicSiteAuthActionsVariant = 'landing' | 'public' | 'legal';

// Prerendered pages: reading the session on the server would make every one
// dynamic, so the flag cookie is read after hydration. Until then the visitor's
// version renders, which is right for a crawler and for the common case.
export const PublicSiteAuthActions = ({
    size,
    variant,
}: {
    size: 'xs' | 'sm' | 'default';
    variant: PublicSiteAuthActionsVariant;
}) => {
    const buttonSize = size === 'default' ? undefined : size;
    const isClient = useIsClient();
    const signedIn = isClient && hasSessionFlag(document.cookie);
    // A school owner here is asked to leave a contact, not to open a learner account.
    const offersRegistration =
        usePathname() !== publicRoutes.forSchools.format();

    if (signedIn) {
        return (
            <Button
                asChild
                size={buttonSize}
                icon={LayoutDashboard}
                className="whitespace-nowrap"
            >
                <Link href={dashboardRoutes.home.format()}>
                    <span className="hidden sm:inline">Wróć do panelu</span>
                    <span className="sm:hidden">Panel</span>
                </Link>
            </Button>
        );
    }

    return (
        <>
            <Button
                asChild
                variant="ghost"
                size={buttonSize}
                className="hidden whitespace-nowrap sm:inline-flex"
            >
                <Link href={authRoutes.login.format()}>Zaloguj się</Link>
            </Button>

            {/* Narrower sides below sm: at 360px the 24px padding of size `sm`
                pushed this button 0.73px past the screen, so every public
                page scrolled sideways. */}
            {offersRegistration && (
                <Button
                    asChild
                    size={buttonSize}
                    className="whitespace-nowrap max-sm:px-4"
                >
                    <Link href={authRoutes.register.format()}>
                        {variant === 'landing' ? (
                            <>
                                {/* Full "darmowe" CTA only from xl; on mid widths the
                                nav links plus the longer label would overflow the
                                header, so below xl fall back to the short label. */}
                                <span className="xl:hidden">Załóż konto</span>
                                <span className="hidden xl:inline">
                                    Załóż darmowe konto
                                </span>
                            </>
                        ) : (
                            'Załóż konto'
                        )}
                    </Link>
                </Button>
            )}
        </>
    );
};
