import { MapPin, Percent, ShieldCheck, Star } from 'lucide-react';

import { IconText } from '@/components/IconText';
import { MetricTileGrid } from '@/components/metrics';
import { Badge } from '@/components/ui/badge';

import { formatPercent, formatRating } from '@/lib/formatters/number';
import { formatReviewsCount } from '@/utils/reviewHelper';

import type { SchoolDetails } from '../../../lib/schemas';
import { SchoolInfoEmptyValue } from './SchoolInfoEmptyValue';
import { SchoolProfileMetricTile } from './SchoolProfileMetricTile';

const getFullAddress = ({ street, postalCode, city }: SchoolDetails) =>
    [street, `${postalCode} ${city}`.trim()].filter(Boolean).join(', ');

const getRegistryDetails = (schoolDetails: SchoolDetails) =>
    [
        schoolDetails.registryNumber
            ? `Nr wpisu OSK: ${schoolDetails.registryNumber}`
            : null,
        schoolDetails.registryAuthority || null,
    ]
        .filter(Boolean)
        .join(' · ');

export const SchoolProfileOverview = ({
    schoolDetails,
}: {
    schoolDetails: SchoolDetails;
}) => {
    const {
        schoolName,
        description,
        rating,
        reviewCount,
        passRate,
        categories,
        isRegistryVerified,
    } = schoolDetails;
    const descriptionText = description.trim();
    const registryDetails = getRegistryDetails(schoolDetails);

    return (
        <section className="space-y-4 px-2 sm:px-3">
            <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-bold text-gray-950">
                        {schoolName}
                    </h2>

                    {isRegistryVerified && (
                        <Badge variant="success">Zweryfikowany OSK</Badge>
                    )}
                </div>

                <IconText icon={MapPin} iconClassName="size-4">
                    <span className="text-sm">
                        {getFullAddress(schoolDetails)}
                    </span>
                </IconText>

                {descriptionText ? (
                    <p className="text-muted-foreground text-sm">
                        {descriptionText}
                    </p>
                ) : (
                    <SchoolInfoEmptyValue>
                        Brak opisu szkoły w profilu publicznym.
                    </SchoolInfoEmptyValue>
                )}
            </div>

            <MetricTileGrid className="sm:grid-cols-3 xl:grid-cols-3">
                <SchoolProfileMetricTile
                    icon={Star}
                    label="Średnia opinii"
                    value={formatRating(rating)}
                />
                <SchoolProfileMetricTile
                    icon={ShieldCheck}
                    label="Opinie"
                    value={formatReviewsCount(reviewCount)}
                />
                <SchoolProfileMetricTile
                    icon={Percent}
                    label="Zdawalność"
                    value={formatPercent(passRate)}
                />
            </MetricTileGrid>

            <div className="space-y-2">
                <p className="text-sm font-bold text-gray-950">
                    Kategorie w profilu publicznym
                </p>
                {categories.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                        {categories.map((category) => (
                            <Badge key={category} variant="default">
                                Kat. {category}
                            </Badge>
                        ))}
                    </div>
                ) : (
                    <SchoolInfoEmptyValue>
                        Brak aktywnych ofert przyjmujących zapisy.
                    </SchoolInfoEmptyValue>
                )}
            </div>

            {registryDetails && (
                <p className="text-muted-foreground text-xs">
                    {registryDetails}
                </p>
            )}
        </section>
    );
};
