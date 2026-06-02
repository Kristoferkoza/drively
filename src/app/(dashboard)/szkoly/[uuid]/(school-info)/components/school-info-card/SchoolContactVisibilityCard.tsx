import type { ReactNode } from 'react';

import { Clock, Globe, Mail, MapPin, Phone } from 'lucide-react';

import { IconText } from '@/components/IconText';

import { normalizeWebsiteHref } from '@/utils/href';

import type { SchoolDetails } from '../../../lib/schemas';
import { SchoolInfoEmptyValue } from './SchoolInfoEmptyValue';

const ContactLink = ({
    href,
    children,
}: {
    href: string;
    children: ReactNode;
}) => (
    <a href={href} className="text-primary text-sm hover:underline">
        {children}
    </a>
);

export const SchoolContactVisibilityCard = ({
    schoolDetails,
}: {
    schoolDetails: SchoolDetails;
}) => {
    const { phone, email, website, openingHours, location } = schoolDetails;
    const phoneNumber = phone.trim();
    const emailAddress = email.trim();
    const openingHoursText = openingHours.trim();
    const websiteLabel = website?.trim() ?? '';
    const websiteHref = normalizeWebsiteHref(websiteLabel);

    return (
        <section className="space-y-3 rounded-xl border border-gray-100 bg-gray-50 p-4">
            <p className="text-sm font-bold text-gray-950">
                Kontakt i widoczność
            </p>

            <IconText icon={Phone} iconClassName="size-4">
                {phoneNumber ? (
                    <ContactLink href={`tel:${phoneNumber}`}>
                        {phoneNumber}
                    </ContactLink>
                ) : (
                    <SchoolInfoEmptyValue>
                        Brak numeru telefonu.
                    </SchoolInfoEmptyValue>
                )}
            </IconText>

            <IconText icon={Mail} iconClassName="size-4">
                {emailAddress ? (
                    <ContactLink href={`mailto:${emailAddress}`}>
                        {emailAddress}
                    </ContactLink>
                ) : (
                    <SchoolInfoEmptyValue>
                        Brak adresu e-mail.
                    </SchoolInfoEmptyValue>
                )}
            </IconText>

            <IconText icon={Globe} iconClassName="size-4">
                {websiteHref ? (
                    <a
                        href={websiteHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary text-sm hover:underline"
                    >
                        {websiteLabel}
                    </a>
                ) : (
                    <SchoolInfoEmptyValue>
                        Brak strony internetowej.
                    </SchoolInfoEmptyValue>
                )}
            </IconText>

            <IconText icon={MapPin} iconClassName="size-4">
                {location ? (
                    <a
                        href={location.googleMapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary text-sm hover:underline"
                    >
                        Pokaż lokalizację w Google Maps
                    </a>
                ) : (
                    <SchoolInfoEmptyValue>
                        Brak dokładnych współrzędnych mapy.
                    </SchoolInfoEmptyValue>
                )}
            </IconText>

            <IconText icon={Clock} iconClassName="size-4" align="start">
                {openingHoursText ? (
                    <span className="text-muted-foreground text-sm">
                        {openingHoursText}
                    </span>
                ) : (
                    <SchoolInfoEmptyValue>
                        Brak tekstowych godzin otwarcia w profilu publicznym.
                    </SchoolInfoEmptyValue>
                )}
            </IconText>
        </section>
    );
};
