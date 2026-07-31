import { Globe, Mail, MapPin, Phone } from 'lucide-react';

import { IconText } from '@/components/IconText';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { normalizeWebsiteHref } from '@/utils/href';

import type { DrivingSchoolDetails } from '../lib/schemas';
import { SchoolContactHours } from './SchoolContactHours';

/**
 * One contact card for both halves of the funnel (L26-MKT-03).
 *
 * The public profile used to render its own copy, and the copy had drifted: no
 * click-to-call, opening hours as raw text instead of parsed rows, and a second
 * home-grown URL sanitiser that dropped every website a school had typed
 * without `https://`. One component means the SEO surface - the one strangers
 * actually land on - stops being the weaker of the two.
 */
export const SchoolContactCard = ({
    school,
}: {
    school: DrivingSchoolDetails;
}) => {
    const websiteHref = normalizeWebsiteHref(school.website);

    return (
        <Card className="h-fit">
            <CardHeader>
                <CardTitle>Kontakt</CardTitle>
            </CardHeader>

            <CardContent className="space-y-3">
                {/* The postal address only the public copy used to show. */}
                <IconText icon={MapPin} iconClassName="size-4" childrenAsText>
                    {school.address ? `${school.address}, ` : ''}
                    {school.city}
                </IconText>

                <IconText icon={Phone} iconClassName="size-4">
                    <a
                        href={`tel:${school.phone.replace(/\s/g, '')}`}
                        className="text-primary-text text-sm"
                    >
                        {school.phone}
                    </a>
                </IconText>

                <IconText icon={Mail} iconClassName="size-4">
                    <a
                        href={`mailto:${school.email}`}
                        className="text-primary-text text-sm"
                    >
                        {school.email}
                    </a>
                </IconText>

                {websiteHref && (
                    <IconText icon={Globe} iconClassName="size-4">
                        <a
                            href={websiteHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-primary-text text-sm"
                        >
                            {school.website}
                        </a>
                    </IconText>
                )}

                {school.location && (
                    <IconText icon={MapPin} iconClassName="size-4">
                        <a
                            href={school.location.googleMapsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-primary-text text-sm"
                        >
                            Pokaż dokładną lokalizację w Google Maps
                        </a>
                    </IconText>
                )}

                <SchoolContactHours openingHours={school.openingHours} />
            </CardContent>
        </Card>
    );
};
