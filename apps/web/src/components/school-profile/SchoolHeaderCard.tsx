import { MapPin, Star } from 'lucide-react';

import { Heading } from '@/components/Heading';
import { SchoolLogo } from '@/components/SchoolLogo';
import type { DrivingSchoolDetails } from '@/components/school-profile/schemas';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';

import type { LicenseCategoryCode } from '@/lib/category';
import { cn } from '@/lib/cn';
import {
    EMPTY_RATING_LABEL,
    formatPassRate,
    formatRating,
} from '@/lib/formatters/number';
import { formatReviewsCount } from '@/utils/review-helper';

interface MetricProps {
    label: string;
    value: string;
    valueClassName?: string;
}

const Metric = ({ label, value, valueClassName }: MetricProps) => (
    <div className="flex-1 text-center">
        <p className={cn('text-2xl font-bold', valueClassName)}>{value}</p>
        <p className="text-muted-foreground text-xs">{label}</p>
    </div>
);

interface SchoolHeaderCardProps {
    school: DrivingSchoolDetails;
    selectedCategory: LicenseCategoryCode | null;
}

export const SchoolHeaderCard = ({
    school,
    selectedCategory,
}: SchoolHeaderCardProps) => (
    <Card>
        <CardContent className="space-y-4">
            <div className="flex items-start justify-between gap-4">
                <div className="flex min-w-0 items-start gap-3">
                    <SchoolLogo
                        logoUrl={school.logoUrl}
                        schoolName={school.name}
                        className="size-14"
                    />
                    <div className="min-w-0">
                        <Heading level={1} size="md" className="truncate">
                            {school.name}
                        </Heading>

                        <div className="text-muted-foreground flex items-center gap-2 text-sm">
                            <MapPin
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                            <span>
                                {school.address}, {school.city}
                            </span>
                        </div>
                    </div>
                </div>

                <div className="flex shrink-0 flex-col items-end gap-1">
                    <div
                        className="flex items-center gap-1"
                        aria-label={`Ocena: ${formatRating(school.rating, {
                            fallback: EMPTY_RATING_LABEL,
                        })}`}
                    >
                        <Star
                            className="size-5 shrink-0 fill-yellow-500 text-yellow-500"
                            aria-hidden="true"
                        />
                        <span className="text-lg font-bold">
                            {formatRating(school.rating, {
                                fallback: EMPTY_RATING_LABEL,
                            })}
                        </span>
                    </div>
                    <span className="text-muted-foreground text-xs">
                        {formatReviewsCount(school.reviewCount)}
                    </span>
                </div>
            </div>

            <div className="flex flex-wrap gap-2">
                {school.isRegistryVerified && (
                    <Badge variant="success">Zweryfikowany OSK</Badge>
                )}

                {school.categories.map((cat) => {
                    const isSelected = cat === selectedCategory;

                    return (
                        <Badge
                            key={cat}
                            variant={isSelected ? 'secondary' : 'default'}
                        >
                            Kat. {cat}
                        </Badge>
                    );
                })}
            </div>

            {/* items-end, not items-center: a metric whose value is a phrase
                rather than a number has a shorter line box, and centring the
                columns would leave the two captions on different lines. */}
            <div className="border-border flex items-end gap-4 border-y py-3">
                {/* Below the k-anonymity threshold the backend sends nothing,
                    and the placeholder phrase was rendering at the size and in
                    the green of a real result. Missing data is not a value and
                    not a success (DESIGN.md, loading/empty/error/data). */}
                <Metric
                    label="Zdawalność"
                    value={formatPassRate(school.passRate)}
                    valueClassName={
                        school.passRate === null
                            ? 'text-muted-foreground text-sm font-normal'
                            : 'text-success-text'
                    }
                />
                <Metric label="Pojazdów" value={`${school.vehicles.length}`} />
            </div>

            <div className="space-y-2">
                <p className="text-muted-foreground text-sm">
                    {school.description}
                </p>

                {school.registryNumber && (
                    <p className="text-muted-foreground text-xs">
                        Nr wpisu OSK: {school.registryNumber}
                        {school.registryAuthority
                            ? ` · ${school.registryAuthority}`
                            : ''}
                    </p>
                )}
            </div>
        </CardContent>
    </Card>
);
