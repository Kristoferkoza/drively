import type { Control } from 'react-hook-form';

import { InputFormField } from '@/components/form-fields';

import type { SchoolSettingsOrganizationUpdateInput } from '../../../lib/settings/schemas';

interface SchoolOrganizationEditableFieldsProps {
    control: Control<SchoolSettingsOrganizationUpdateInput>;
    disabled: boolean;
}

export const SchoolOrganizationEditableFields = ({
    control,
    disabled,
}: SchoolOrganizationEditableFieldsProps) => (
    <>
        <InputFormField
            control={control}
            name="registryNumber"
            label="Numer w rejestrze"
            disabled={disabled}
        />

        <InputFormField
            control={control}
            name="registryAuthority"
            label="Organ prowadzący rejestr"
            disabled={disabled}
        />
    </>
);
