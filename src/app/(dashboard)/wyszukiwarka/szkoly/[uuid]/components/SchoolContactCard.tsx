import { Clock, Globe, Mail, Phone } from 'lucide-react';

import { IconText } from '@/components/IconText';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import type { DrivingSchoolDetails } from '@/lib/school/schemas';

interface SchoolContactCardProps {
    school: DrivingSchoolDetails;
}

const normalizeWebsiteHref = (website?: string | null) => {
    const value = website?.trim();
    if (!value) return null;

    if (value.startsWith('http://') || value.startsWith('https://'))
        return value;
    return `https://${value}`;
};

export const SchoolContactCard = ({ school }: SchoolContactCardProps) => {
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

                <IconText icon={Clock} iconClassName="size-4">
                    <span className="text-muted-foreground text-sm">
                        {school.openingHours}
                    </span>
                </IconText>
            </CardContent>
        </Card>
    );
};
