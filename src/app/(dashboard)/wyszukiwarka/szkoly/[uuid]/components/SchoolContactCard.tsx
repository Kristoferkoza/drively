import { Clock, Globe, Mail, Phone } from 'lucide-react';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import type { DrivingSchoolDetails } from '@/lib/school/schemas';

export const SchoolContactCard = ({
    school,
}: {
    school: DrivingSchoolDetails;
}) => {
    return (
        <Card>
            <CardHeader className="pb-2">
                <CardTitle>Kontakt</CardTitle>
            </CardHeader>

            <CardContent className="space-y-3">
                <Row icon={<Phone className="size-4 shrink-0" aria-hidden="true" />}>
                    <a
                        href={`tel:${school.phone}`}
                        className="text-primary text-sm"
                    >
                        {school.phone}
                    </a>
                </Row>

                <Row icon={<Mail className="size-4 shrink-0" aria-hidden="true" />}>
                    <a
                        href={`mailto:${school.email}`}
                        className="text-primary text-sm"
                    >
                        {school.email}
                    </a>
                </Row>

                {school.website && (
                    <Row
                        icon={<Globe className="size-4 shrink-0" aria-hidden="true" />}
                    >
                        <a
                            href={
                                school.website.startsWith('http')
                                    ? school.website
                                    : `https://${school.website}`
                            }
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-primary text-sm"
                        >
                            {school.website}
                        </a>
                    </Row>
                )}

                <Row icon={<Clock className="size-4 shrink-0" aria-hidden="true" />}>
                    <span className="text-muted-foreground text-sm">
                        {school.openingHours}
                    </span>
                </Row>
            </CardContent>
        </Card>
    );
};

const Row = ({
    icon,
    children,
}: {
    icon: React.ReactNode;
    children: React.ReactNode;
}) => (
    <div className="flex items-center gap-3">
        <span className="text-muted-foreground">{icon}</span>
        {children}
    </div>
);
