import type { Control } from 'react-hook-form';

import { InputFormField } from '@/components/form-fields';

import type { SchoolSettingsDataUpdateInput } from '../../../lib/settings/schemas';

interface SchoolDataLinksFieldsProps {
    control: Control<SchoolSettingsDataUpdateInput>;
    disabled: boolean;
}

export const SchoolDataLinksFields = ({
    control,
    disabled,
}: SchoolDataLinksFieldsProps) => (
    <>
        <InputFormField
            control={control}
            name="website"
            label="Strona internetowa"
            type="url"
            disabled={disabled}
            placeholder="https://"
        />

        <InputFormField
            control={control}
            name="imageUrl"
            label="Adres zdjęcia"
            type="url"
            disabled={disabled}
            placeholder="https://"
        />
    </>
);
