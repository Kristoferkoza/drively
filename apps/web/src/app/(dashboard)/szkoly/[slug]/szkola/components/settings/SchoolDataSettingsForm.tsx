'use client';

import { InputFormField } from '@/components/form-fields';

import { useFormStateToast } from '@/hooks/useFormStateToast';
import { useHookFormActionState } from '@/hooks/useHookFormActionState';

import { updateSchoolSettingsAction } from '../../lib/settings/actions';
import {
    schoolSettingsDataUpdateSchema,
    type SchoolSettingsData,
} from '../../lib/settings/schemas';
import { SchoolSettingsFormCard } from './SchoolSettingsFormCard';
import { SchoolDataAddressFields } from './school-data-settings/SchoolDataAddressFields';
import { SchoolDataContactFields } from './school-data-settings/SchoolDataContactFields';
import { SchoolDataCoordinatesFields } from './school-data-settings/SchoolDataCoordinatesFields';
import { SchoolDataPublicFields } from './school-data-settings/SchoolDataPublicFields';
import { getSchoolDataDefaultValues } from './school-data-settings/schoolDataFormDefaults';

interface SchoolDataSettingsFormProps {
    schoolSlug: string;
    settings: SchoolSettingsData;
    canEdit: boolean;
}

export const SchoolDataSettingsForm = ({
    schoolSlug,
    settings,
    canEdit,
}: SchoolDataSettingsFormProps) => {
    const { form, formRef, handleSubmit, state, pending } =
        useHookFormActionState({
            action: updateSchoolSettingsAction,
            schema: schoolSettingsDataUpdateSchema,
            defaultFormValues: getSchoolDataDefaultValues(schoolSlug, settings),
        });

    const fieldsDisabled = !canEdit || pending;

    useFormStateToast(state);

    return (
        <SchoolSettingsFormCard
            title="Dane szkoły"
            description="Aktualizuj dane publiczne, adresowe i kontaktowe widoczne w profilu szkoły oraz używane w panelu pracy."
            schoolSlug={schoolSlug}
            section="data"
            canEdit={canEdit}
            pending={pending}
            submitLabel="Zapisz dane"
            form={form}
            formRef={formRef}
            handleSubmit={handleSubmit}
        >
            <div className="grid gap-4 sm:grid-cols-2">
                <SchoolDataPublicFields
                    control={form.control}
                    disabled={fieldsDisabled}
                />
                <SchoolDataAddressFields
                    control={form.control}
                    disabled={fieldsDisabled}
                />
                <InputFormField
                    control={form.control}
                    name="phone"
                    label="Telefon"
                    disabled={fieldsDisabled}
                />
                <SchoolDataCoordinatesFields
                    control={form.control}
                    disabled={fieldsDisabled}
                />
                <SchoolDataContactFields
                    control={form.control}
                    disabled={fieldsDisabled}
                />
                <InputFormField
                    control={form.control}
                    name="website"
                    label="Strona internetowa"
                    type="url"
                    disabled={fieldsDisabled}
                    placeholder="https://"
                />
            </div>
        </SchoolSettingsFormCard>
    );
};
