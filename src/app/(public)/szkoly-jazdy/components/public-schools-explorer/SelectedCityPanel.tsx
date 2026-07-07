import Link from 'next/link';

import { MapPin } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

import { publicRoutes } from '@/lib/routes';

import { schoolCountLabel } from '../../lib/pluralize';
import type { PublicCity } from '../../lib/schemas';
import { hasCityCoordinates } from './cityMapUtils';

interface SelectedCityPanelProps {
    city: PublicCity | null;
}

const EmptyCityPanel = () => (
    <Card className="h-full">
        <CardContent className="flex h-full min-h-72 flex-col justify-center gap-3 p-6">
            <div className="bg-primary/10 text-primary flex size-12 items-center justify-center rounded-full">
                <MapPin className="size-6" aria-hidden="true" />
            </div>
            <div className="space-y-2">
                <h2 className="font-archivo text-xl font-bold tracking-tight">
                    Wybierz miasto
                </h2>
                <p className="text-muted-foreground text-sm leading-6">
                    Kliknij pinezkę na mapie albo skorzystaj z wyszukiwarki, aby
                    zobaczyć szkoły jazdy w wybranym mieście.
                </p>
            </div>
        </CardContent>
    </Card>
);

export const SelectedCityPanel = ({ city }: SelectedCityPanelProps) => {
    if (!city) {
        return <EmptyCityPanel />;
    }

    const cityPath = publicRoutes.city.format({ citySlug: city.citySlug });
    const featuredSchools = city.featuredSchools.slice(0, 5);

    return (
        <Card className="h-full">
            <CardContent className="space-y-5 p-6">
                <div className="space-y-2">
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
                        mieście.
                    </p>
                    {!hasCityCoordinates(city) && (
                        <p className="text-muted-foreground rounded-lg border p-3 text-sm">
                            To miasto jest dostępne w widoku listy.
                        </p>
                    )}
                </div>

                {featuredSchools.length > 0 && (
                    <div className="space-y-3">
                        <h3 className="text-sm font-bold">Wybrane szkoły</h3>
                        <ul className="space-y-2" aria-label="Wybrane szkoły">
                            {featuredSchools.map((school) => (
                                <li
                                    key={school.slug}
                                    className="border-border flex items-center justify-between gap-3 rounded-lg border p-3 text-sm"
                                >
                                    <span className="min-w-0 truncate font-bold">
                                        {school.name}
                                    </span>
                                    {school.rating !== null &&
                                        school.rating !== undefined &&
                                        school.rating > 0 && (
                                            <span className="text-muted-foreground shrink-0 text-xs">
                                                {school.rating.toFixed(1)}/5
                                            </span>
                                        )}
                                </li>
                            ))}
                        </ul>
                    </div>
                )}

                <Button asChild className="w-full">
                    <Link href={cityPath}>
                        Zobacz wszystkie szkoły w {city.city}
                    </Link>
                </Button>
            </CardContent>
        </Card>
    );
};
