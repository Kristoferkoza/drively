'use client';

import { useFormStateToast } from '@/hooks/use-form-state-toast';
import { useHookFormActionState } from '@/hooks/use-hook-form-action-state';
import type { SchoolPolicy } from '@/lib/work-permissions';

import { updateSchoolOrganizationAction } from '../../lib/settings/actions';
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
import { getSchoolOrganizationDefaultValues } from './school-organization-settings/school-organization-form-defaults';

interface SchoolOrganizationSettingsFormProps {
    schoolSlug: string;
    organization: SchoolSettingsOrganization;
    canEdit: boolean;
    capabilities: SchoolPolicy['capabilities'];
    updatedAt: Date;
}

export const SchoolOrganizationSettingsForm = ({
    schoolSlug,
    organization,
    canEdit,
    capabilities,
    updatedAt,
}: SchoolOrganizationSettingsFormProps) => {
    const { form, formRef, handleSubmit, state, pending } =
        useHookFormActionState({
            action: updateSchoolOrganizationAction,
            schema: schoolSettingsOrganizationUpdateSchema,
            defaultFormValues: getSchoolOrganizationDefaultValues(
                schoolSlug,
                organization,
            ),
        });

    const fieldsDisabled = !canEdit || pending;

    useFormStateToast(state, {
        onSuccess: () => form.reset(form.getValues()),
    });

    return (
        <div className="space-y-4">
            <SchoolSettingsFormCard
                canEdit={canEdit}
                updatedAt={updatedAt}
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
                        joinCodeEnabled={organization.joinCodeEnabled}
                        canEdit={canEdit}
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
                capabilities={capabilities}
            />
        </div>
    );
};
