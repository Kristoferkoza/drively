'use client';

import { useFormStateToast } from '@/hooks/useFormStateToast';
import { useHookFormActionState } from '@/hooks/useHookFormActionState';

import { updateSchoolSettingsAction } from '../../lib/settings/actions';
import {
    schoolSettingsOrganizationUpdateSchema,
    type SchoolSettingsOrganization,
} from '../../lib/settings/schemas';
import { SchoolSettingsFormCard } from './SchoolSettingsFormCard';
import { SchoolJoinCodeControls } from './school-organization-settings/SchoolJoinCodeControls';
import { SchoolOrganizationEditableFields } from './school-organization-settings/SchoolOrganizationEditableFields';
import {
    SchoolOrganizationStats,
    SchoolRegistryStatus,
} from './school-organization-settings/SchoolOrganizationMetadata';
import { getSchoolOrganizationDefaultValues } from './school-organization-settings/schoolOrganizationFormDefaults';

interface SchoolOrganizationSettingsFormProps {
    schoolSlug: string;
    organization: SchoolSettingsOrganization;
    canEdit: boolean;
}

export const SchoolOrganizationSettingsForm = ({
    schoolSlug,
    organization,
    canEdit,
}: SchoolOrganizationSettingsFormProps) => {
    const { form, formRef, handleSubmit, state, pending } =
        useHookFormActionState({
            action: updateSchoolSettingsAction,
            schema: schoolSettingsOrganizationUpdateSchema,
            defaultFormValues: getSchoolOrganizationDefaultValues(
                schoolSlug,
                organization,
            ),
        });

    const fieldsDisabled = !canEdit || pending;

    useFormStateToast(state);

    return (
        <div className="space-y-4">
            <SchoolSettingsFormCard
                title="Organizacja szkoły"
                description="Zarządzaj danymi rejestrowymi szkoły i sprawdzaj podstawowe liczniki operacyjne."
                schoolSlug={schoolSlug}
                section="organization"
                canEdit={canEdit}
                pending={pending}
                submitLabel="Zapisz organizację"
                form={form}
                formRef={formRef}
                handleSubmit={handleSubmit}
            >
                <div className="grid gap-4 sm:grid-cols-2">
                    <SchoolJoinCodeControls
                        schoolSlug={schoolSlug}
                        joinCode={organization.joinCode}
                        control={form.control}
                        canEdit={canEdit}
                        disabled={fieldsDisabled}
                    />
                    <SchoolRegistryStatus organization={organization} />
                    <SchoolOrganizationEditableFields
                        control={form.control}
                        disabled={fieldsDisabled}
                    />
                </div>
            </SchoolSettingsFormCard>

            <SchoolOrganizationStats
                schoolSlug={schoolSlug}
                organization={organization}
            />
        </div>
    );
};
