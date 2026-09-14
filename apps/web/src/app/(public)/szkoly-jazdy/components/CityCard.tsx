import Link from 'next/link';

import { MapPin } from 'lucide-react';

import { Heading } from '@/components/Heading';
import { IconText } from '@/components/IconText';
import { schoolCountLabel } from '@/components/school-search/labels';
import type { SearchCity } from '@/components/school-search/schemas';
import { Card, CardContent } from '@/components/ui/card';

import { publicRoutes } from '@/lib/routes';

interface CityCardProps {
    city: SearchCity;
}

export const CityCard = ({ city }: CityCardProps) => (
    <Card className="focus-within:ring-primary hover:border-primary/60 relative transition-colors focus-within:ring-2">
        <CardContent className="space-y-1 p-4">
            <Heading level={2}>
                <Link
                    href={publicRoutes.city.format({ citySlug: city.citySlug })}
                    className="after:absolute after:inset-0 focus:outline-none"
                >
                    {city.city}
                </Link>
            </Heading>
            <IconText
                icon={MapPin}
                size="sm"
                className="text-muted-foreground"
                childrenAsText
            >
                {schoolCountLabel(city.schoolCount)}
            </IconText>
        </CardContent>
    </Card>
);
