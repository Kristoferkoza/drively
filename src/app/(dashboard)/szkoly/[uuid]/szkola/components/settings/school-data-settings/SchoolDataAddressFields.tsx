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

        <InputFormField
            control={control}
            name="latitude"
            label="Szerokość geograficzna"
            type="number"
            step="0.000001"
            inputMode="decimal"
            disabled={disabled}
            placeholder="np. 52.229700"
            description="Uzupełnij razem z długością, aby pokazać link Google Maps i filtrować szkoły po odległości."
        />

        <InputFormField
            control={control}
            name="longitude"
            label="Długość geograficzna"
            type="number"
            step="0.000001"
            inputMode="decimal"
            disabled={disabled}
            placeholder="np. 21.013200"
            description="Wartość możesz skopiować z dokładnej lokalizacji szkoły w Google Maps."
        />
    </>
);
