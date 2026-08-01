import Image from 'next/image';
import Link from 'next/link';

import { CheckCircle, MapPin, Star } from 'lucide-react';

import { IconText } from '@/components/IconText';
import { SchoolLogo } from '@/components/SchoolLogo';
import { SchoolCoverFallback } from '@/components/brand/SchoolCoverFallback';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';

import {
    getCourseLowestPrice,
    pickCourse,
} from '@/app/(dashboard)/wyszukiwarka/szkoly/lib/utils';
import { formatMoney } from '@/lib/formatters/money';
import { formatPassRate, formatRating } from '@/lib/formatters/number';
import { resolveMediaUrl } from '@/lib/media-url';
import { publicRoutes } from '@/lib/routes';

import type { PublicSchoolListItem } from '../lib/schemas';

interface PublicSchoolCardProps {
    school: PublicSchoolListItem;
}

export const PublicSchoolCard = ({ school }: PublicSchoolCardProps) => {
    const course = pickCourse(school.courses, null);
    const lowestPrice = course ? getCourseLowestPrice(course) : null;
    const imageSrc = resolveMediaUrl(school.imageUrl);
    const href = publicRoutes.school.format({
        citySlug: school.citySlug,
        schoolSlug: school.slug,
    });

    return (
        <Card className="border-border group focus-within:ring-primary hover:border-primary/60 relative overflow-hidden transition-colors focus-within:ring-2">
            <div className="relative h-36 overflow-hidden">
                {imageSrc ? (
                    <Image
                        src={imageSrc}
                        alt={`Zdjęcie szkoły: ${school.name}`}
                        fill
                        sizes="(max-width: 768px) 100vw, 600px"
                        className="object-cover"
                        priority={false}
                    />
                ) : (
                    <SchoolCoverFallback schoolName={school.name} />
                )}
                <div className="absolute top-3 right-3">
                    {school.rating > 0 ? (
                        <Badge className="bg-background/90 text-foreground border-0 backdrop-blur-sm">
                            <Star
                                className="size-3 shrink-0 fill-yellow-500 text-yellow-500"
                                aria-hidden="true"
                            />
                            {formatRating(school.rating)}
                        </Badge>
                    ) : (
                        // No reviews is not zero: a star with "0.0" is
                        // indistinguishable from the worst rating. The list
                        // only carries the rating (no reviewCount), so
                        // rating>0 is the signal that reviews exist.
                        <Badge className="bg-background/90 text-muted-foreground border-0 backdrop-blur-sm">
                            Nowa
                        </Badge>
                    )}
                </div>
            </div>

            <CardContent className="space-y-4 p-4">
                <div className="space-y-1">
                    <div className="flex items-start gap-3">
                        <SchoolLogo
                            logoUrl={school.logoUrl}
                            schoolName={school.name}
                            className="mt-0.5 size-12"
                        />
                        <h2 className="text-foreground min-w-0 text-lg font-bold">
                            <Link
                                href={href}
                                className="after:absolute after:inset-0 focus:outline-none"
                            >
                                {school.name}
                            </Link>
                        </h2>
                    </div>

                    <IconText
                        icon={MapPin}
                        size="sm"
                        className="text-muted-foreground"
                        textClassName="truncate"
                        childrenAsText
                    >
                        {school.address}, {school.city}
                    </IconText>
                </div>

                <div className="flex flex-wrap gap-2">
                    {school.isRegistryVerified && (
                        <Badge variant="success">Zweryfikowany OSK</Badge>
                    )}
                    {school.categories.map((category) => (
                        <Badge key={category} showIcon={false}>
                            kat. {category}
                        </Badge>
                    ))}
                </div>

                <div className="border-border flex items-center justify-between border-t pt-3">
                    <IconText
                        icon={CheckCircle}
                        size="sm"
                        iconTone="success"
                        className="text-muted-foreground"
                        childrenAsText
                    >
                        Zdawalność {formatPassRate(school.passRate)}
                    </IconText>
                    {lowestPrice !== null && (
                        <div className="text-right">
                            <span className="text-muted-foreground text-xs">
                                od{' '}
                            </span>
                            <span className="text-primary-text font-bold">
                                {formatMoney(lowestPrice)}
                            </span>
                        </div>
                    )}
                </div>
            </CardContent>
        </Card>
    );
};
