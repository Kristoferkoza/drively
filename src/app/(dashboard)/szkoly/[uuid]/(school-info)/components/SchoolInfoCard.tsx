import { Building2, Clock, MapPin, Phone } from 'lucide-react';

import { IconText } from '@/components/IconText';
import { WeeklyAvailabilityHours } from '@/components/time/WeeklyAvailabilityHours';
import { Separator } from '@/components/ui/separator';

import { DashboardCardWrapper } from '../../components/DashboardCardWrapper';
import type { SchoolDetails } from '../../lib/schemas';
import { mockSchoolAvailability } from '../lib/mock';

export const SchoolInfoCard = ({
    schoolDetails,
}: {
    schoolDetails: SchoolDetails;
}) => {
    const { uuid, schoolName, street, postalCode, city, phone, email } =
        schoolDetails;
    const schoolAvailability = mockSchoolAvailability;

    return (
        <DashboardCardWrapper
            title="Informacje o szkole"
            schoolUuid={uuid}
            href="ustawienia"
            icon={Building2}
            iconColor="gray"
            contentClassName="px-4 sm:px-3 pt-2"
        >
            <div className="space-y-4">
                <div className="flex flex-col sm:flex-row">
                    <div className="space-y-2 px-2 sm:flex-1 sm:px-3">
                        <IconText icon={MapPin} iconClassName="size-4">
                            Adres biura
                        </IconText>

                        <div className="text-sm">
                            <strong>{schoolName}</strong>
                            <p>{street}</p>
                            <p>
                                {postalCode} {city}
                            </p>
                        </div>
                    </div>

                    <div className="px-2 py-3 sm:hidden sm:px-3">
                        <Separator />
                    </div>

                    <div className="hidden px-2 sm:flex sm:px-3">
                        <Separator
                            orientation="vertical"
                            className="self-stretch"
                        />
                    </div>

                    <div className="space-y-2 px-2 sm:flex-1 sm:px-3">
                        <IconText icon={Phone} iconClassName="size-4">
                            Kontakt
                        </IconText>

                        <div className="space-y-1 text-sm">
                            <p>
                                Numer telefonu: <strong>{phone}</strong>
                            </p>
                            <p>
                                Adres email: <strong>{email}</strong>
                            </p>
                        </div>
                    </div>
                </div>

                <Separator />

                <div className="space-y-2">
                    <IconText
                        icon={Clock}
                        className="px-2 sm:px-3"
                        iconClassName="size-4"
                    >
                        Godziny otwarcia
                    </IconText>

                    <WeeklyAvailabilityHours
                        availability={schoolAvailability}
                        dayLabelVariant="short"
                    />
                </div>
            </div>
        </DashboardCardWrapper>
    );
};
