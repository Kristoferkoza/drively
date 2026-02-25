import { Mail, MapPin, Phone } from 'lucide-react';

import { WeeklyAvailabilityHours } from '@/components/time/WeeklyAvailabilityHours';

import { CardWrapper } from '../../components/CardWrapper';
import { mockSchoolAvailability } from '../lib/mock';

export const SchoolInfoCard = ({
    schoolUuid,
    showOpeningHours = true,
}: {
    schoolUuid: string;
    showOpeningHours?: boolean;
}) => {
    // na sztywno (placeholder)
    const officeLabel = 'Biuro OSK V-Max';
    const street = 'ul. Marszałkowska 87';
    const postalCity = '00-683 Warszawa';
    const phone = '+48 22 456 78 90';
    const email = 'warszawa@osk-vmax.pl';

    return (
        <CardWrapper
            title="Informacje o szkole"
            contentClassName="px-4 sm:px-3"
            schoolUuid={schoolUuid}
            href="ustawienia"
        >
            <div className="space-y-4">
                {/* Adres + kontakt */}
                <div className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded-lg border p-3">
                        <div className="text-muted-foreground flex items-center gap-2 text-xs">
                            <MapPin className="size-4" aria-hidden="true" />
                            <span>Adres biura</span>
                        </div>
                        <div className="mt-1 text-sm">
                            <p className="font-medium">{officeLabel}</p>
                            <p>{street}</p>
                            <p>{postalCity}</p>
                        </div>
                    </div>

                    <div className="rounded-lg border p-3">
                        <div className="text-muted-foreground text-xs">
                            Kontakt
                        </div>

                        <div className="mt-2 space-y-1 text-sm">
                            <a
                                href={`tel:${phone.replace(/\s/g, '')}`}
                                className="hover:bg-accent -mx-2 flex items-center gap-2 rounded-md px-2 py-1"
                            >
                                <Phone className="size-4" aria-hidden="true" />
                                <span className="font-medium">{phone}</span>
                            </a>

                            <a
                                href={`mailto:${email}`}
                                className="hover:bg-accent -mx-2 flex items-center gap-2 rounded-md px-2 py-1"
                            >
                                <Mail className="size-4" aria-hidden="true" />
                                <span className="font-medium">{email}</span>
                            </a>
                        </div>
                    </div>
                </div>

                {/* Godziny otwarcia */}
                {showOpeningHours && (
                    <div className="border-t pt-3">
                        <div className="text-muted-foreground mb-2 text-xs">
                            Godziny otwarcia
                        </div>
                        <WeeklyAvailabilityHours
                            availability={mockSchoolAvailability}
                            dayLabelVariant="short"
                        />
                    </div>
                )}
            </div>
        </CardWrapper>
    );
};
