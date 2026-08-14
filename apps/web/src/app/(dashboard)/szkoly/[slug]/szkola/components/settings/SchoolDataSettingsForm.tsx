'use client';

import { Save } from 'lucide-react';

import { InputFormField } from '@/components/form-fields';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Form } from '@/components/ui/form';

import { useFormStateToast } from '@/hooks/useFormStateToast';
import { useHookFormActionState } from '@/hooks/useHookFormActionState';

import { updateSchoolSettingsAction } from '../../lib/settings/actions';
import {
    schoolSettingsDataUpdateSchema,
    type SchoolSettingsData,
} from '../../lib/settings/schemas';
import { SettingsFormNotice } from './SettingsFormNotice';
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
                        method="post"
                        ref={formRef}
                        onSubmit={handleSubmit}
                        className="space-y-6"
                        noValidate
                    >
                        <input
                            type="hidden"
                            value={schoolSlug}
                            {...form.register('schoolSlug')}
                        />
                        <input
                            type="hidden"
                            value="data"
                            {...form.register('section')}
                        />

                        <SettingsFormNotice canEdit={canEdit} />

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

                        <div className="flex sm:justify-end">
                            <Button
                                type="submit"
                                className="w-full sm:w-auto"
                                icon={Save}
                                loading={pending}
                                disabled={!canEdit}
                            >
                                Zapisz dane
                            </Button>
                        </div>
                    </form>
                </Form>
            </CardContent>
        </Card>
    );
};
