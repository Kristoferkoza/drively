import type { Control } from 'react-hook-form';

import { InputFormField } from '@/components/form-fields';

import type { SchoolSettingsDataUpdateInput } from '../../../lib/settings/schemas';

interface SchoolDataContactFieldsProps {
    control: Control<SchoolSettingsDataUpdateInput>;
    disabled: boolean;
}

export const SchoolDataContactFields = ({
    control,
    disabled,
}: SchoolDataContactFieldsProps) => (
    <>
        <InputFormField
            control={control}
            name="phone"
            label="Telefon"
            disabled={disabled}
        />

        <InputFormField
            control={control}
            name="email"
            label="E-mail"
            type="email"
            disabled={disabled}
        />

        <InputFormField
            control={control}
            name="openingHours"
            label="Godziny otwarcia"
            disabled={disabled}
            placeholder="np. Pon-Pt 8:00-18:00"
        />
    </>
);
