import type { Control } from 'react-hook-form';

import { InputFormField, TextareaFormField } from '@/components/form-fields';

import type { SchoolSettingsDataUpdateInput } from '../../../lib/settings/schemas';

interface SchoolDataPublicFieldsProps {
    control: Control<SchoolSettingsDataUpdateInput>;
    disabled: boolean;
}

export const SchoolDataPublicFields = ({
    control,
    disabled,
}: SchoolDataPublicFieldsProps) => (
    <>
        <InputFormField
            control={control}
            name="name"
            label="Nazwa szkoły"
            className="sm:col-span-2"
            disabled={disabled}
            required
        />

        <TextareaFormField
            control={control}
            name="description"
            label="Opis szkoły"
            className="sm:col-span-2"
            disabled={disabled}
            placeholder="Krótki opis oferty, zespołu i sposobu prowadzenia kursów."
        />
    </>
);
