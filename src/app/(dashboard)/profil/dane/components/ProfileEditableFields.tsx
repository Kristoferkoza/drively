'use client';

import type { Control } from 'react-hook-form';

import { DatePickerFormField, InputFormField } from '@/components/form-fields';

import type { UserProfileFormInput, UserProfileInput } from '../lib/schemas';
import { ReadOnlyProfileField } from './ReadOnlyProfileField';

interface ProfileEditableFieldsProps {
    control: Control<UserProfileFormInput, unknown, UserProfileInput>;
    email: UserProfileInput['email'];
    idPrefix: string;
}

export const ProfileEditableFields = ({
    control,
    email,
    idPrefix,
}: ProfileEditableFieldsProps) => (
    <>
        <InputFormField
            control={control}
            name="firstName"
            label="Imię"
            autoComplete="given-name"
        />

        <InputFormField
            control={control}
            name="lastName"
            label="Nazwisko"
            autoComplete="family-name"
        />

        <ReadOnlyProfileField
            id={`${idPrefix}-email`}
            label="Adres e-mail"
            value={email}
            helpText="Zmiana adresu e-mail będzie dostępna po dodaniu weryfikacji"
            displayClassName="text-muted-foreground"
        />

        <DatePickerFormField
            control={control}
            name="birthDate"
            label="Data urodzenia"
            placeholder="Wybierz datę urodzenia"
        />

        <InputFormField
            control={control}
            name="phone"
            label="Numer telefonu"
            autoComplete="tel"
            inputMode="tel"
        />
    </>
);
