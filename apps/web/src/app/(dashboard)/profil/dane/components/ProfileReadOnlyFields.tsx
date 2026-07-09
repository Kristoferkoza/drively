import { formatDate } from '@/lib/formatters/date';

import type { UserProfile } from '../lib/schemas';
import { ReadOnlyProfileField } from './ReadOnlyProfileField';

interface ProfileReadOnlyFieldsProps {
    idPrefix: string;
    profile: UserProfile;
}

export const ProfileReadOnlyFields = ({
    idPrefix,
    profile,
}: ProfileReadOnlyFieldsProps) => (
    <>
        <ReadOnlyProfileField
            id={`${idPrefix}-firstName`}
            label="Imię"
            value={profile.firstName}
        />

        <ReadOnlyProfileField
            id={`${idPrefix}-lastName`}
            label="Nazwisko"
            value={profile.lastName}
        />

        <ReadOnlyProfileField
            id={`${idPrefix}-email`}
            label="Adres e-mail"
            value={profile.email}
            helpText="Zmiana adresu e-mail będzie dostępna po dodaniu weryfikacji"
            displayClassName="text-muted-foreground"
        />

        <ReadOnlyProfileField
            id={`${idPrefix}-birthDate`}
            label="Data urodzenia"
            value={
                profile.birthDate
                    ? formatDate(profile.birthDate, {
                          fallback: profile.birthDate,
                      })
                    : profile.birthDate
            }
        />

        <ReadOnlyProfileField
            id={`${idPrefix}-phone`}
            label="Numer telefonu"
            value={profile.phone}
        />
    </>
);
