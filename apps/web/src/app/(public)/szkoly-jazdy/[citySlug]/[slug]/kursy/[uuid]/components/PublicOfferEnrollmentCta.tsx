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

// Prerendered for search engines, so reading the session on the server would turn
// every offer page dynamic. The flag cookie is read after hydration: a guest sees
// the visitor version, which is crawler-correct and the common case.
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
