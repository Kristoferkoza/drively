import { MapPin } from 'lucide-react';

import { IconText } from '@/components/IconText';
import type { DrivingSchoolDetails } from '@/components/school-profile/schemas';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { SchoolContactHours } from './SchoolContactHours';

/**
 * One card for both halves of the funnel (L26-MKT-03): where the school is and
 * when it is open.
 *
 * The public profile used to render its own copy, and the copy had drifted: no
 * click-to-call and opening hours as raw text instead of parsed rows. One
 * component means the SEO surface - the one strangers actually land on - stops
 * being the weaker of the two.
 *
 * The phone number and the e-mail address are deliberately not here
 * (L26-MKT-05), and neither is the website (L26-MKT-07): the endpoint behind
 * this card stopped sending all three, and before a purchase the inquiry form
 * is the contact path. Hence the title: a card headed "Kontakt" with no way to
 * make contact reads as a bug.
 */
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
