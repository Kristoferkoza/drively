'use client';

import { useEffect } from 'react';

import type { SelectOption } from '@/components/select';
import { Card, CardContent } from '@/components/ui/card';
import { Form } from '@/components/ui/form';

import { useFormStateToast } from '@/hooks/useFormStateToast';
import { useHookFormActionState } from '@/hooks/useHookFormActionState';
import { driverZoneRoutes } from '@/lib/routes';

import { submitEducationalMaterial } from '../lib/actions';
import { educationalMaterialSubmissionFormSchema } from '../lib/schemas';
import { DriverZonePublicationRules } from './DriverZonePublicationRules';
import { DriverZoneSubmissionFormActions } from './submission-forms/DriverZoneSubmissionFormActions';
import { EducationalMaterialAccessSection } from './submission-forms/EducationalMaterialAccessSection';
import { EducationalMaterialAuthorSection } from './submission-forms/EducationalMaterialAuthorSection';
import { EducationalMaterialClassificationSection } from './submission-forms/EducationalMaterialClassificationSection';
import { EducationalMaterialDescriptionSection } from './submission-forms/EducationalMaterialDescriptionSection';
import { EDUCATIONAL_MATERIAL_SUBMISSION_DEFAULT_VALUES } from './submission-forms/defaultValues';

interface EducationalMaterialSubmissionFormProps {
    licenseCategoryOptions: SelectOption[];
    tagOptions: SelectOption[];
}

export const EducationalMaterialSubmissionForm = ({
    licenseCategoryOptions,
    tagOptions,
}: EducationalMaterialSubmissionFormProps) => {
    const { form, formRef, handleSubmit, state, pending } =
        useHookFormActionState({
            action: submitEducationalMaterial,
            schema: educationalMaterialSubmissionFormSchema,
            defaultFormValues: EDUCATIONAL_MATERIAL_SUBMISSION_DEFAULT_VALUES,
        });

    useFormStateToast(state);

    useEffect(() => {
        if (!state.success) return;
        form.reset(EDUCATIONAL_MATERIAL_SUBMISSION_DEFAULT_VALUES);
    }, [form, state.success]);

    return (
        <Card>
            <CardContent className="pt-6">
                <Form {...form}>
                    <form
                        ref={formRef}
                        onSubmit={handleSubmit}
                        className="space-y-8"
                        noValidate
                    >
                        <DriverZonePublicationRules variant="material" />
                        <EducationalMaterialDescriptionSection />
                        <EducationalMaterialClassificationSection
                            licenseCategoryOptions={licenseCategoryOptions}
                            tagOptions={tagOptions}
                        />
                        <EducationalMaterialAccessSection />
                        <EducationalMaterialAuthorSection />
                        <DriverZoneSubmissionFormActions
                            cancelHref={driverZoneRoutes.educationalMaterials.format()}
                            pending={pending}
                        />
                    </form>
                </Form>
            </CardContent>
        </Card>
    );
};
