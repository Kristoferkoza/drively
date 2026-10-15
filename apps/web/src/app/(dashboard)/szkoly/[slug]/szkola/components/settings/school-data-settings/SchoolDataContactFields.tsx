import type { Control } from 'react-hook-form';

import { InputFormField, PhoneFormField } from '@/components/form-fields';

import type { SchoolSettingsDataUpdateInput } from '../../../lib/settings/schemas';
import { SchoolDataOpeningHoursField } from './SchoolDataOpeningHoursField';

interface SchoolDataContactFieldsProps {
    control: Control<SchoolSettingsDataUpdateInput>;
    disabled: boolean;
}

export const SchoolDataContactFields = ({
    control,
    disabled,
}: SchoolDataContactFieldsProps) => (
    <>
        <PhoneFormField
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
            name="website"
            label="Strona internetowa"
            type="url"
            disabled={disabled}
            placeholder="https://"
            className="sm:col-span-2"
        />

        <SchoolDataOpeningHoursField control={control} disabled={disabled} />
    </>
);
