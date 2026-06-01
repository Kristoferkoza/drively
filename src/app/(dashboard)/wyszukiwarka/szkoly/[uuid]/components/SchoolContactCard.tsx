import { Clock, Globe, Mail, MapPin, Phone } from 'lucide-react';

import { IconText } from '@/components/IconText';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { normalizeWebsiteHref } from '@/utils/href';

import type { DrivingSchoolDetails } from '../lib/schemas';

export const SchoolContactCard = ({
    school,
}: {
    school: DrivingSchoolDetails;
}) => {
    const websiteHref = normalizeWebsiteHref(school.website);

    return (
        <Card>
            <CardHeader>
                <CardTitle>Kontakt</CardTitle>
            </CardHeader>

            <CardContent className="space-y-3">
                <IconText icon={Phone} iconClassName="size-4">
                    <a
                        href={`tel:${school.phone}`}
                        className="text-primary text-sm"
                    >
                        {school.phone}
                    </a>
                </IconText>

                <IconText icon={Mail} iconClassName="size-4">
                    <a
                        href={`mailto:${school.email}`}
                        className="text-primary text-sm"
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
                            className="text-primary text-sm"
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
                            className="text-primary text-sm"
                        >
                            Pokaż dokładną lokalizację w Google Maps
                        </a>
                    </IconText>
                )}

                <IconText icon={Clock} iconClassName="size-4">
                    <span className="text-muted-foreground text-sm">
                        {school.openingHours}
                    </span>
                </IconText>
            </CardContent>
        </Card>
    );
};
