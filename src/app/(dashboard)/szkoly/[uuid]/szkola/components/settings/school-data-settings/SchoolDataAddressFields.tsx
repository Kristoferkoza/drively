import type { Control } from 'react-hook-form';

import { InputFormField } from '@/components/form-fields';

import type { SchoolSettingsDataUpdateInput } from '../../../lib/settings/schemas';

interface SchoolDataAddressFieldsProps {
    control: Control<SchoolSettingsDataUpdateInput>;
    disabled: boolean;
}

export const SchoolDataAddressFields = ({
    control,
    disabled,
}: SchoolDataAddressFieldsProps) => (
    <>
        <InputFormField
            control={control}
            name="city"
            label="Miasto"
            disabled={disabled}
            required
        />

        <InputFormField
            control={control}
            name="street"
            label="Ulica i numer"
            disabled={disabled}
        />

        <InputFormField
            control={control}
            name="postalCode"
            label="Kod pocztowy"
            disabled={disabled}
        />
    </>
);
