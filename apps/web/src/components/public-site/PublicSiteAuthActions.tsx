'use client';

import Link from 'next/link';

import { LayoutDashboard } from 'lucide-react';

import { Button } from '@/components/ui/button';

import { useIsClient } from '@/hooks/use-is-client';
import { hasSessionFlag } from '@/lib/auth/cookies';

type PublicSiteAuthActionsVariant = 'landing' | 'public' | 'legal';

/**
 * The right-hand side of the public header.
 *
 * These pages are prerendered for search engines, so the session cannot be read
 * on the server without making every one of them dynamic. The flag cookie is
 * read after hydration instead: until then the visitor's version renders, which
 * is both the correct answer for a crawler and the common case.
 *
 * Without this a signed-in learner following a link from their own panel - the
 * driver zone points at nine public pages - was invited to create the account
 * they were already using, with no way back to the panel.
 */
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

    if (signedIn) {
        return (
            <Button
                asChild
                size={buttonSize}
                icon={LayoutDashboard}
                className="whitespace-nowrap"
            >
                <Link href="/strona-glowna">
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
                <Link href="/logowanie">
                    <span className="sm:hidden">Logowanie</span>
                    <span className="hidden sm:inline">Zaloguj się</span>
                </Link>
            </Button>

            <Button asChild size={buttonSize} className="whitespace-nowrap">
                <Link href="/rejestracja">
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
        </>
    );
};
