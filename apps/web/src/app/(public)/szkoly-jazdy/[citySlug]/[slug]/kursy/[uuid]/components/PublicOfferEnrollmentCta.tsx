'use client';

import Link from 'next/link';

import { ArrowRightIcon } from 'lucide-react';

import { Button } from '@/components/ui/button';

import { useIsClient } from '@/hooks/use-is-client';
import { hasSessionFlag } from '@/lib/auth/cookies';

import { getOfferEnrollmentCta } from '../lib/enrollment-cta';

interface PublicOfferEnrollmentCtaProps {
    enrollmentNextTarget: string;
    seatsHint: string | null;
}

/**
 * The offer page's single conversion action.
 *
 * The page is prerendered for search engines (see PublicSiteAuthActions), so
 * the session cannot be read on the server without turning every offer page
 * dynamic. The flag cookie is read after hydration instead: a guest sees the
 * visitor version first, which is both the crawler-correct answer and the
 * common case.
 *
 * Without this a signed-in student had no CTA on this page that led anywhere
 * but a login wall, with no way back to the offer (QA-WEB-049).
 */
export const PublicOfferEnrollmentCta = ({
    enrollmentNextTarget,
    seatsHint,
}: PublicOfferEnrollmentCtaProps) => {
    const isClient = useIsClient();
    const signedIn = isClient && hasSessionFlag(document.cookie);
    const cta = getOfferEnrollmentCta(
        signedIn,
        enrollmentNextTarget,
        seatsHint,
    );

    return (
        <div className="border-border bg-muted/40 flex flex-wrap items-center justify-between gap-4 rounded-lg border p-6">
            <div className="space-y-1">
                <p className="font-bold">Chcesz zapisać się na ten kurs?</p>
                <p className="text-muted-foreground text-sm">{cta.hint}</p>
            </div>

            <div className="flex flex-col items-start gap-1">
                <Button asChild icon={ArrowRightIcon} iconPosition="end">
                    <Link
                        href={cta.href}
                        rel={cta.secondary ? 'nofollow' : undefined}
                    >
                        {cta.label}
                    </Link>
                </Button>
                {cta.secondary && (
                    <Link
                        href={cta.secondary.href}
                        rel="nofollow"
                        className="text-muted-foreground hover:text-foreground text-xs underline underline-offset-2"
                    >
                        {cta.secondary.label}
                    </Link>
                )}
            </div>
        </div>
    );
};
