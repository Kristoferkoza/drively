import { Clock, Globe, Mail, MapPin, Phone } from 'lucide-react';

import { IconText } from '@/components/IconText';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import type { PublicSchoolDetails } from '../../../lib/schemas';

interface PublicSchoolContactCardProps {
    school: PublicSchoolDetails;
}

export const PublicSchoolContactCard = ({
    school,
}: PublicSchoolContactCardProps) => (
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
            {school.website && (
                <IconText icon={Globe} size="sm">
                    <a
                        href={school.website}
                        target="_blank"
                        rel="noopener noreferrer nofollow"
                        className="text-primary hover:underline"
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
