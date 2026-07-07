import { GraduationCap } from 'lucide-react';

import { Card, CardContent } from '@/components/ui/card';

import { schoolCountLabel } from '../../lib/pluralize';
import type { PublicCity } from '../../lib/schemas';
import { FeaturedSchoolCard } from './FeaturedSchoolCard';

interface FeaturedSchoolsSectionProps {
    city: PublicCity | null;
}

export const FeaturedSchoolsSection = ({
    city,
}: FeaturedSchoolsSectionProps) => {
    if (!city) {
        return null;
    }

    const featuredSchools = city.featuredSchools.slice(0, 6);

    if (featuredSchools.length === 0) {
        return null;
    }

    return (
        <Card>
            <CardContent className="space-y-4 p-4 sm:p-5 lg:p-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex gap-3">
                        <div className="bg-primary/10 text-primary flex size-10 shrink-0 items-center justify-center rounded-xl">
                            <GraduationCap
                                className="size-5"
                                aria-hidden="true"
                            />
                        </div>
                        <div className="space-y-1">
                            <h3 className="font-archivo text-xl font-bold tracking-tight">
                                Wybrane szkoły w {city.city}
                            </h3>
                            <p className="text-muted-foreground text-sm leading-6">
                                Pokazujemy kilka przykładowych szkół z listy
                                {` ${schoolCountLabel(city.schoolCount)}.`}
                            </p>
                        </div>
                    </div>
                </div>

                <ul
                    className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3"
                    aria-label={`Wybrane szkoły jazdy w mieście ${city.city}`}
                >
                    {featuredSchools.map((school) => (
                        <FeaturedSchoolCard
                            key={school.slug}
                            citySlug={city.citySlug}
                            school={school}
                        />
                    ))}
                </ul>
            </CardContent>
        </Card>
    );
};
