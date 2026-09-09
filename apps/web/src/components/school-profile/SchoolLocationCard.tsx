import { MapPin } from 'lucide-react';

import { IconText } from '@/components/IconText';
import type { DrivingSchoolDetails } from '@/components/school-profile/schemas';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { SchoolContactHours } from './SchoolContactHours';

// One card for both halves of the funnel: where the school is and when it is
// open. The public profile used to render its own copy, and that copy had
// drifted, with no click-to-call and opening hours as raw text. The phone
// number, the e-mail and the website are deliberately absent, because the
// endpoint stopped sending them and the inquiry form is the contact path.
export const SchoolLocationCard = ({
    school,
}: {
    school: DrivingSchoolDetails;
}) => {
    return (
        <Card className="h-fit">
            <CardHeader>
                <CardTitle>Adres i godziny</CardTitle>
            </CardHeader>

            <CardContent className="space-y-3">
                {/* The postal address only the public copy used to show. */}
                <IconText icon={MapPin} iconClassName="size-4" childrenAsText>
                    {school.address ? `${school.address}, ` : ''}
                    {school.city}
                </IconText>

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
