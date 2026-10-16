'use client';

import { FormSection } from '@/components/form-controls';

import { useFormStateToast } from '@/hooks/use-form-state-toast';
import { useHookFormActionState } from '@/hooks/use-hook-form-action-state';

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
import { getSchoolDataDefaultValues } from './school-data-settings/school-data-form-defaults';

interface SchoolDataSettingsFormProps {
    schoolSlug: string;
    settings: SchoolSettingsData;
    canEdit: boolean;
    updatedAt: Date;
}

export const SchoolDataSettingsForm = ({
    schoolSlug,
    settings,
    canEdit,
    updatedAt,
}: SchoolDataSettingsFormProps) => {
    const { form, formRef, handleSubmit, state, pending } =
        useHookFormActionState({
            action: updateSchoolSettingsAction,
            schema: schoolSettingsDataUpdateSchema,
            defaultFormValues: getSchoolDataDefaultValues(schoolSlug, settings),
        });

    const fieldsDisabled = !canEdit || pending;

    useFormStateToast(state, {
        onSuccess: () => form.reset(form.getValues()),
    });

    return (
        <SchoolSettingsFormCard
            canEdit={canEdit}
            updatedAt={updatedAt}
            pending={pending}
            submitLabel="Zapisz dane"
            form={form}
            formRef={formRef}
            handleSubmit={handleSubmit}
        >
            <FormSection title="Szkoła">
                <div className="grid gap-4 sm:grid-cols-2">
                    <SchoolDataPublicFields
                        control={form.control}
                        disabled={fieldsDisabled}
                    />
                </div>
            </FormSection>
            <FormSection title="Adres">
                <div className="grid gap-4 sm:grid-cols-2">
                    <SchoolDataAddressFields
                        control={form.control}
                        disabled={fieldsDisabled}
                    />
                    <SchoolDataCoordinatesFields
                        control={form.control}
                        disabled={fieldsDisabled}
                    />
                </div>
            </FormSection>
            <FormSection title="Kontakt">
                <div className="grid gap-4 sm:grid-cols-2">
                    <SchoolDataContactFields
                        control={form.control}
                        disabled={fieldsDisabled}
                    />
                </div>
            </FormSection>
        </SchoolSettingsFormCard>
    );
};
