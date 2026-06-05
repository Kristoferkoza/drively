import Image from 'next/image';
import { useRouter } from 'next/navigation';

import { CheckCircle, ExternalLink, MapPin, Star } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';

import type { LicenseCategoryCode } from '@/lib/category';
import { formatMoney } from '@/lib/formatters/money';
import { formatPercent, formatRating } from '@/lib/formatters/number';
import { searchRoutes } from '@/lib/routes';

import type { DrivingSchool } from '../lib/schemas';
import { pickCourse } from '../lib/utils';
import { SchoolCategories } from './SchoolCategories';

interface SchoolCardProps {
    school: DrivingSchool;
    selectedCategory: LicenseCategoryCode | null;
}

export const SchoolCard = ({ school, selectedCategory }: SchoolCardProps) => {
    const router = useRouter();
    const course = pickCourse(school.courses, selectedCategory);
    const hasDistance = school.distanceKm !== null;

    const imageSrc =
        school.imageUrl ||
        'https://images.unsplash.com/photo-1449965408869-eaa3f722e40d?w=800';

    const href = `${searchRoutes.school.format({ schoolUuid: school.uuid })}${
        selectedCategory
            ? `?${new URLSearchParams({ kategoria: selectedCategory })}`
            : ''
    }`;

    return (
        <Card
            className="border-border cursor-pointer overflow-hidden transition-all duration-200 hover:shadow-lg"
            role="link"
            tabIndex={0}
            onClick={() => router.push(href)}
            onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') router.push(href);
            }}
        >
            <div className="relative h-36 overflow-hidden">
                <Image
                    src={imageSrc}
                    alt={`Zdjęcie szkoły: ${school.name}`}
                    fill
                    sizes="(max-width: 768px) 100vw, 600px"
                    className="object-cover"
                    priority={false}
                />
                <div className="absolute top-3 right-3 flex gap-2">
                    <Badge className="bg-background/90 text-foreground border-0 backdrop-blur-sm">
                        <Star
                            className="size-3 shrink-0 fill-yellow-500 text-yellow-500"
                            aria-hidden="true"
                        />
                        {formatRating(school.rating)}
                    </Badge>
                </div>
            </div>

            <CardContent className="space-y-4 p-4">
                <div className="space-y-1">
                    <h3 className="text-foreground text-lg font-bold">
                        {school.name}
                    </h3>

                    <div className="text-muted-foreground flex items-center gap-2 text-sm">
                        <MapPin
                            className="size-4 shrink-0"
                            aria-hidden="true"
                        />
                        <span className="truncate">
                            {school.address}, {school.city}
                        </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-sm">
                        {hasDistance && (
                            <span className="text-muted-foreground">
                                {school.distanceKm} km od Ciebie
                            </span>
                        )}

                        {school.location && (
                            <a
                                href={school.location.googleMapsUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-primary inline-flex items-center gap-1 text-sm font-bold"
                                onClick={(event) => event.stopPropagation()}
                            >
                                Google Maps
                                <ExternalLink
                                    className="size-3"
                                    aria-hidden="true"
                                />
                            </a>
                        )}
                    </div>
                </div>

                <div className="space-y-2">
                    <SchoolCategories
                        categories={school.categories}
                        selectedCategory={selectedCategory}
                    />
                    <div className="flex flex-wrap gap-2">
                        {school.isRegistryVerified && (
                            <Badge variant="success">Zweryfikowany OSK</Badge>
                        )}
                        {course?.installmentsAvailable && (
                            <Badge showIcon={false}>Raty dostępne</Badge>
                        )}
                        {typeof course?.practiceHours === 'number' && (
                            <Badge showIcon={false}>
                                {course.practiceHours} h praktyki
                            </Badge>
                        )}
                    </div>
                </div>

                <div className="border-border flex items-center justify-between border-t pt-3">
                    <div className="text-muted-foreground flex items-center gap-2 text-sm">
                        <CheckCircle
                            className="size-4 text-green-600"
                            aria-hidden="true"
                        />
                        <span>Zdawalność {formatPercent(school.passRate)}</span>
                    </div>
                    {course && (
                        <div className="text-right">
                            <span className="text-muted-foreground text-xs">
                                od{' '}
                            </span>
                            <span className="text-primary font-bold">
                                {formatMoney(course.basePrice)}
                            </span>
                        </div>
                    )}
                </div>
            </CardContent>
        </Card>
    );
};
