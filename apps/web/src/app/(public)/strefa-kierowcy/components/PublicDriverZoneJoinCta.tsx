import Link from 'next/link';

import { ArrowRight } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { createNextPathHref } from '@/lib/auth/next-path';
import { driverZoneRoutes } from '@/lib/routes';
import { getCurrentUserOptional } from '@/server/auth/user';

interface PublicDriverZoneJoinCtaProps {
    /** Where to return after signing in, so the reader keeps their place. */
    returnTo: string;
}

/**
 * The invitation at the end of a public guide.
 *
 * The bargain of this zone: knowledge is public, state is private. A guest is
 * never told to sign in to keep reading; they are told what the product knows
 * about them once they do, which is the part a guide cannot supply. Somebody
 * already signed in sees the way into their own panel instead.
 */
export const PublicDriverZoneJoinCta = async ({
    returnTo,
}: PublicDriverZoneJoinCtaProps) => {
    const viewer = await getCurrentUserOptional();

    return (
        <Card variant="summary">
            <CardHeader>
                <CardTitle>
                    {viewer
                        ? 'Zobacz, gdzie stoisz na tej drodze'
                        : 'Ta droga wygląda inaczej, gdy produkt wie o Tobie'}
                </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
                <p className="text-muted-foreground text-sm">
                    {viewer
                        ? 'W Strefie kierowcy pokazujemy, czego brakuje w Twoich dokumentach, na kogo czekasz i jakie masz najbliższe terminy.'
                        : 'Po założeniu konta Strefa kierowcy pokazuje, na którym etapie jesteś, czego brakuje w Twoich dokumentach i na kogo aktualnie czekasz: na szkołę, urząd czy WORD.'}
                </p>

                <Button
                    asChild
                    size="sm"
                    icon={ArrowRight}
                    iconPosition="end"
                    className="max-sm:min-h-11"
                >
                    <Link
                        href={
                            viewer
                                ? driverZoneRoutes.hub.format()
                                : createNextPathHref('/rejestracja', returnTo)
                        }
                    >
                        {viewer
                            ? 'Przejdź do Strefy kierowcy'
                            : 'Załóż konto i sprawdź swój etap'}
                    </Link>
                </Button>
            </CardContent>
        </Card>
    );
};
