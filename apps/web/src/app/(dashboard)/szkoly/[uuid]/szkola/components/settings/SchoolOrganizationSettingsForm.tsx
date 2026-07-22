'use client';

import { Save } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Form } from '@/components/ui/form';
import { Spinner } from '@/components/ui/spinner';

import { useFormStateToast } from '@/hooks/useFormStateToast';
import { useHookFormActionState } from '@/hooks/useHookFormActionState';

import { updateSchoolSettingsAction } from '../../lib/settings/actions';
import {
    schoolSettingsOrganizationUpdateSchema,
    type SchoolSettingsOrganization,
} from '../../lib/settings/schemas';
import { SettingsFormNotice } from './SettingsFormNotice';
import { SchoolJoinCodeControls } from './school-organization-settings/SchoolJoinCodeControls';
import { SchoolOrganizationEditableFields } from './school-organization-settings/SchoolOrganizationEditableFields';
import {
    SchoolOrganizationStats,
    SchoolRegistryStatus,
} from './school-organization-settings/SchoolOrganizationMetadata';
import { getSchoolOrganizationDefaultValues } from './school-organization-settings/schoolOrganizationFormDefaults';

interface SchoolOrganizationSettingsFormProps {
    schoolUuid: string;
    organization: SchoolSettingsOrganization;
    canEdit: boolean;
}

export const SchoolOrganizationSettingsForm = ({
    schoolUuid,
    organization,
    canEdit,
}: SchoolOrganizationSettingsFormProps) => {
    const { form, formRef, handleSubmit, state, pending } =
        useHookFormActionState({
            action: updateSchoolSettingsAction,
            schema: schoolSettingsOrganizationUpdateSchema,
            defaultFormValues: getSchoolOrganizationDefaultValues(
                schoolUuid,
                organization,
            ),
        });

    const fieldsDisabled = !canEdit || pending;

    useFormStateToast(state);

    return (
        <div className="space-y-4">
            <Card>
                <CardHeader>
                    <CardTitle>Organizacja szkoły</CardTitle>
                    <CardDescription>
                        Zarządzaj danymi rejestrowymi szkoły i sprawdzaj
                        podstawowe liczniki operacyjne.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <Form {...form}>
                        <form
                            ref={formRef}
                            onSubmit={handleSubmit}
                            className="space-y-6"
                            noValidate
                        >
                            <input
                                type="hidden"
                                value={schoolUuid}
                                {...form.register('schoolUuid')}
                            />
                            <input
                                type="hidden"
                                value="organization"
                                {...form.register('section')}
                            />

                            <SettingsFormNotice canEdit={canEdit} />

                            <div className="grid gap-4 sm:grid-cols-2">
                                <SchoolJoinCodeControls
                                    schoolUuid={schoolUuid}
                                    joinCode={organization.joinCode}
                                    control={form.control}
                                    canEdit={canEdit}
                                    disabled={fieldsDisabled}
                                />
                                <SchoolRegistryStatus
                                    organization={organization}
                                />
                                <SchoolOrganizationEditableFields
                                    control={form.control}
                                    disabled={fieldsDisabled}
                                />
                            </div>

                            <div className="flex sm:justify-end">
                                <Button
                                    type="submit"
                                    className="w-full sm:w-auto"
                                    disabled={!canEdit || pending}
                                >
                                    {pending ? (
                                        <Spinner />
                                    ) : (
                                        <Save
                                            className="size-4"
                                            aria-hidden="true"
                                        />
                                    )}
                                    Zapisz organizację
                                </Button>
                            </div>
                        </form>
                    </Form>
                </CardContent>
            </Card>

            <SchoolOrganizationStats
                schoolUuid={schoolUuid}
                organization={organization}
            />
        </div>
    );
};
