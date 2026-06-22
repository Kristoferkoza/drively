import type { Control } from 'react-hook-form';

import { InputFormField } from '@/components/form-fields';

import type { SchoolSettingsDataUpdateInput } from '../../../lib/settings/schemas';

interface SchoolDataPhoneFieldProps {
    control: Control<SchoolSettingsDataUpdateInput>;
    disabled: boolean;
}

export const SchoolDataPhoneField = ({
    control,
    disabled,
}: SchoolDataPhoneFieldProps) => (
    <InputFormField
        control={control}
        name="phone"
        label="Telefon"
        disabled={disabled}
    />
);
