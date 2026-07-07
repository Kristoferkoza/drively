import Link from 'next/link';

import { ArrowRight, MapPin, MousePointerClick } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

import { publicRoutes } from '@/lib/routes';

import { schoolCountLabel } from '../../lib/pluralize';
import type { PublicCity } from '../../lib/schemas';
import { hasCityCoordinates } from './cityMapUtils';

interface SelectedCityPanelProps {
    city: PublicCity | null;
    markerCitiesCount: number;
}

const cityCountLabel = (count: number) => {
    if (count === 1) return '1 miasto';

    const lastDigit = count % 10;
    const lastTwoDigits = count % 100;

    if (
        lastDigit >= 2 &&
        lastDigit <= 4 &&
        !(lastTwoDigits >= 12 && lastTwoDigits <= 14)
    ) {
        return `${count} miasta`;
    }

    return `${count} miast`;
};

const EmptyCityPanel = ({
    markerCitiesCount,
}: {
    markerCitiesCount: number;
}) => (
    <Card className="border-dashed bg-muted/30 h-full overflow-hidden">
        <CardContent className="flex h-full min-h-72 flex-col justify-between gap-6 p-6">
            <div className="space-y-4">
                <div className="bg-primary/10 text-primary flex size-12 items-center justify-center rounded-full">
                    <MapPin className="size-6" aria-hidden="true" />
                </div>
                <div className="space-y-2">
                    <h2 className="font-archivo text-xl font-bold tracking-tight">
                        Wybierz miasto na mapie
                    </h2>
                    <p className="text-muted-foreground text-sm leading-6">
                        Kliknij pinezkę, aby zobaczyć liczbę szkół jazdy i
                        przejść do pełnej listy w wybranym mieście.
                    </p>
                </div>
            </div>

            <div className="bg-background/80 flex items-center gap-3 rounded-xl border p-3">
                <div className="bg-muted text-muted-foreground flex size-9 shrink-0 items-center justify-center rounded-lg">
                    <MousePointerClick className="size-4" aria-hidden="true" />
                </div>
                <p className="text-muted-foreground text-xs leading-5">
                    Na mapie widzisz {cityCountLabel(markerCitiesCount)}, w
                    których są dostępne szkoły jazdy.
                </p>
            </div>
        </CardContent>
    </Card>
);

export const SelectedCityPanel = ({
    city,
    markerCitiesCount,
}: SelectedCityPanelProps) => {
    if (!city) {
        return <EmptyCityPanel markerCitiesCount={markerCitiesCount} />;
    }

    const cityPath = publicRoutes.city.format({ citySlug: city.citySlug });
    const hasFeaturedSchools = city.featuredSchools.length > 0;

    return (
        <Card className="h-full">
            <CardContent className="flex h-full flex-col gap-5 p-6">
                <div className="space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                        <h2 className="font-archivo text-2xl font-bold tracking-tight">
                            {city.city}
                        </h2>
                        <Badge showIcon={false}>
                            {schoolCountLabel(city.schoolCount)}
                        </Badge>
                    </div>
                    <p className="text-muted-foreground text-sm leading-6">
                        Znaleźliśmy {schoolCountLabel(city.schoolCount)} w tym
                        mieście. Otwórz pełną listę
                        {hasFeaturedSchools
                            ? ' albo przejrzyj przykładowe szkoły pod mapą.'
                            : '.'}
                    </p>
                    {!hasCityCoordinates(city) && (
                        <p className="text-muted-foreground rounded-lg border p-3 text-sm">
                            To miasto jest dostępne w widoku listy.
                        </p>
                    )}
                </div>

                <Button asChild className="mt-auto w-full">
                    <Link href={cityPath}>
                        Zobacz wszystkie szkoły w {city.city}
                        <ArrowRight className="size-4" aria-hidden="true" />
                    </Link>
                </Button>
            </CardContent>
        </Card>
    );
};
