import { CheckCircle, MapPin, Star } from 'lucide-react';

import { IconText } from '@/components/IconText';
import { SchoolLogo } from '@/components/SchoolLogo';
import { Badge } from '@/components/ui/badge';

import { formatPassRate, formatRating } from '@/lib/formatters/number';

import type { PublicSchoolDetails } from '../../../lib/schemas';

interface PublicSchoolHeaderProps {
    school: PublicSchoolDetails;
}

export const PublicSchoolHeader = ({ school }: PublicSchoolHeaderProps) => (
    <div className="space-y-3">
        <div className="flex items-start gap-4">
            <SchoolLogo
                logoUrl={school.logoUrl}
                schoolName={school.name}
                className="size-16"
            />
            <div className="min-w-0 space-y-1">
                <h1 className="font-heading text-3xl font-bold tracking-tight">
                    {school.name}
                </h1>
                <IconText
                    icon={MapPin}
                    size="sm"
                    className="text-muted-foreground"
                    childrenAsText
                >
                    {school.address ? `${school.address}, ` : ''}
                    {school.city}
                </IconText>
            </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
            {school.reviewCount > 0 ? (
                <Badge showIcon={false}>
                    <Star
                        className="size-3 shrink-0 fill-yellow-500 text-yellow-500"
                        aria-hidden="true"
                    />
                    {formatRating(school.rating ?? 0)} ({school.reviewCount}{' '}
                    opinii)
                </Badge>
            ) : (
                // No reviews is not a rating of 0,0: show the state, not the number.
                <Badge showIcon={false} className="text-muted-foreground">
                    Brak opinii
                </Badge>
            )}
            <Badge showIcon={false}>
                <CheckCircle
                    className="size-3 shrink-0 text-green-600"
                    aria-hidden="true"
                />
                Zdawalność {formatPassRate(school.passRate)}
            </Badge>
            {school.isRegistryVerified && (
                <Badge variant="success">Zweryfikowany OSK</Badge>
            )}
        </div>

        {school.description && (
            <p className="text-muted-foreground max-w-3xl">
                {school.description}
            </p>
        )}
    </div>
);
