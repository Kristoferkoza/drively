import { Clock, Globe, Mail, MapPin, Phone } from 'lucide-react';

import { IconText } from '@/components/IconText';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import type { PublicSchoolDetails } from '../../../lib/schemas';

interface PublicSchoolContactCardProps {
    school: PublicSchoolDetails;
}

// The page is public and the website value comes from the school - we only
// link http/https to exclude e.g. "javascript:" (XSS through href).
const toSafeWebsiteUrl = (value: string | null): string | null => {
    if (!value) return null;
    try {
        const url = new URL(value);
        return url.protocol === 'http:' || url.protocol === 'https:'
            ? url.toString()
            : null;
    } catch {
        return null;
    }
};

export const PublicSchoolContactCard = ({
    school,
}: PublicSchoolContactCardProps) => {
    const websiteUrl = toSafeWebsiteUrl(school.website);

    return (
        <Card className="h-fit">
            <CardHeader>
                <CardTitle>Kontakt</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
                <IconText icon={MapPin} size="sm" childrenAsText>
                    {school.address ? `${school.address}, ` : ''}
                    {school.city}
                </IconText>
                {school.phone && (
                    <IconText icon={Phone} size="sm" childrenAsText>
                        {school.phone}
                    </IconText>
                )}
                {school.email && (
                    <IconText icon={Mail} size="sm" childrenAsText>
                        {school.email}
                    </IconText>
                )}
                {websiteUrl && (
                    <IconText icon={Globe} size="sm">
                        <a
                            href={websiteUrl}
                            target="_blank"
                            rel="noopener noreferrer nofollow"
                            className="text-primary-text hover:underline"
                        >
                            Strona internetowa
                        </a>
                    </IconText>
                )}
                {school.openingHours && (
                    <IconText icon={Clock} size="sm" childrenAsText>
                        {school.openingHours}
                    </IconText>
                )}
            </CardContent>
        </Card>
    );
};
