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
    schoolSettingsDataUpdateSchema,
    type SchoolSettingsData,
} from '../../lib/settings/schemas';
import { SchoolMediaSettingsSection } from './SchoolMediaSettingsSection';
import { SettingsFormNotice } from './SettingsFormNotice';
import { SchoolDataAddressFields } from './school-data-settings/SchoolDataAddressFields';
import { SchoolDataContactFields } from './school-data-settings/SchoolDataContactFields';
import { SchoolDataCoordinatesFields } from './school-data-settings/SchoolDataCoordinatesFields';
import { SchoolDataLinksFields } from './school-data-settings/SchoolDataLinksFields';
import { SchoolDataPhoneField } from './school-data-settings/SchoolDataPhoneField';
import { SchoolDataPublicFields } from './school-data-settings/SchoolDataPublicFields';
import { getSchoolDataDefaultValues } from './school-data-settings/schoolDataFormDefaults';

interface SchoolDataSettingsFormProps {
    schoolUuid: string;
    settings: SchoolSettingsData;
    canEdit: boolean;
}

export const SchoolDataSettingsForm = ({
    schoolUuid,
    settings,
    canEdit,
}: SchoolDataSettingsFormProps) => {
    const { form, formRef, handleSubmit, state, pending } =
        useHookFormActionState({
            action: updateSchoolSettingsAction,
            schema: schoolSettingsDataUpdateSchema,
            defaultFormValues: getSchoolDataDefaultValues(schoolUuid, settings),
        });

    const fieldsDisabled = !canEdit || pending;

    useFormStateToast(state);

    return (
        <Card>
            <CardHeader>
                <CardTitle>Dane szkoły</CardTitle>
                <CardDescription>
                    Aktualizuj dane publiczne, adresowe i kontaktowe widoczne w
                    profilu szkoły oraz używane w panelu pracy.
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
                            value="data"
                            {...form.register('section')}
                        />

                        <SettingsFormNotice canEdit={canEdit} />

                        <SchoolMediaSettingsSection
                            schoolUuid={schoolUuid}
                            settings={settings}
                            disabled={fieldsDisabled}
                        />

                        <div className="grid gap-4 sm:grid-cols-2">
                            <SchoolDataPublicFields
                                control={form.control}
                                disabled={fieldsDisabled}
                            />
                            <SchoolDataAddressFields
                                control={form.control}
                                disabled={fieldsDisabled}
                            />
                            <SchoolDataPhoneField
                                control={form.control}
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
                            <SchoolDataLinksFields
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
                                Zapisz dane
                            </Button>
                        </div>
                    </form>
                </Form>
            </CardContent>
        </Card>
    );
};
