import { Clock, Globe, Mail, Phone } from 'lucide-react';

import { IconText } from '@/components/IconText';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import type { DrivingSchoolDetails } from '@/lib/school/schemas';

export const SchoolContactCard = ({
    school,
}: {
    school: DrivingSchoolDetails;
}) => {
    const websiteHref = school.website
        ? school.website.startsWith('http')
            ? school.website
            : `https://${school.website}`
        : null;

    return (
        <Card>
            <CardHeader className="pb-2">
                <CardTitle>Kontakt</CardTitle>
            </CardHeader>

            <CardContent className="space-y-3">
                <IconText icon={Phone} align="center" iconClassName="size-4">
                    <a
                        href={`tel:${school.phone}`}
                        className="text-primary text-sm"
                    >
                        {school.phone}
                    </a>
                </IconText>

                <IconText icon={Mail} align="center" iconClassName="size-4">
                    <a
                        href={`mailto:${school.email}`}
                        className="text-primary text-sm"
                    >
                        {school.email}
                    </a>
                </IconText>

                {websiteHref && school.website && (
                    <IconText
                        icon={Globe}
                        align="center"
                        iconClassName="size-4"
                    >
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

                <IconText
                    icon={Clock}
                    align="center"
                    iconClassName="text-muted-foreground size-4"
                >
                    <span className="text-muted-foreground text-sm">
                        {school.openingHours}
                    </span>
                </IconText>
            </CardContent>
        </Card>
    );
};
