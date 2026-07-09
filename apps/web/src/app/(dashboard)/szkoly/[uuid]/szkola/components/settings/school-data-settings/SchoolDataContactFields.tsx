import type { Control } from 'react-hook-form';

import { InputFormField } from '@/components/form-fields';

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
    <div className="grid gap-4 sm:col-span-2 sm:grid-cols-2">
        <InputFormField
            control={control}
            name="email"
            label="E-mail"
            type="email"
            disabled={disabled}
            className="sm:col-span-2"
        />

        <SchoolDataOpeningHoursField control={control} disabled={disabled} />
    </div>
);
