import Link from 'next/link';

import { MapPin } from 'lucide-react';

import { IconText } from '@/components/IconText';
import { Card, CardContent } from '@/components/ui/card';

import { publicRoutes } from '@/lib/routes';

import type { PublicCity } from '../lib/schemas';

interface CityCardProps {
    city: PublicCity;
}

const schoolCountLabel = (count: number): string => {
    if (count === 1) return '1 szkoła jazdy';
    const lastDigit = count % 10;
    const lastTwo = count % 100;
    if (lastDigit >= 2 && lastDigit <= 4 && !(lastTwo >= 12 && lastTwo <= 14)) {
        return `${count} szkoły jazdy`;
    }
    return `${count} szkół jazdy`;
};

export const CityCard = ({ city }: CityCardProps) => (
    <Card className="focus-within:ring-primary relative transition-all duration-200 focus-within:ring-2 hover:shadow-lg">
        <CardContent className="space-y-1 p-4">
            <h2 className="text-lg font-bold">
                <Link
                    href={publicRoutes.city.format({ citySlug: city.citySlug })}
                    className="after:absolute after:inset-0 focus:outline-none"
                >
                    {city.city}
                </Link>
            </h2>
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
