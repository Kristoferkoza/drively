'use client';

import { CheckboxFormField } from '@/components/form-fields';

import { useFormStateToast } from '@/hooks/use-form-state-toast';
import { useHookFormActionState } from '@/hooks/use-hook-form-action-state';

import { updateCourseOfferFlags } from '../lib/actions';
import {
    courseOfferFlagsFormSchema,
    type CourseOfferFlagsFormInput,
} from '../lib/schemas';
import { CourseOfferSectionForm } from './CourseOfferSectionForm';

interface CourseOfferFlagsFormProps {
    defaultFormValues: CourseOfferFlagsFormInput;
    canEdit: boolean;
}

export const CourseOfferFlagsForm = ({
    defaultFormValues,
    canEdit,
}: CourseOfferFlagsFormProps) => {
    const { form, formRef, handleSubmit, state, pending } =
        useHookFormActionState({
            action: updateCourseOfferFlags,
            schema: courseOfferFlagsFormSchema,
            defaultFormValues,
        });

    useFormStateToast(state);

    return (
        <CourseOfferSectionForm
            title="Sprzedaż"
            description="Czy oferta jest widoczna, czy przyjmuje zapisy i czy można ją opłacić w ratach."
            canEdit={canEdit}
            pending={pending}
            submitLabel="Zapisz ustawienia"
            form={form}
            formRef={formRef}
            handleSubmit={handleSubmit}
        >
            <div className="grid gap-3 sm:grid-cols-3">
                <CheckboxFormField
                    control={form.control}
                    name="isActive"
                    label="Oferta aktywna"
                    className="items-center p-3"
                    checkboxClassName="mt-0"
                    contentClassName="space-y-0"
                />
                <CheckboxFormField
                    control={form.control}
                    name="acceptsEnrollments"
                    label="Przyjmuje zapisy"
                    className="items-center p-3"
                    checkboxClassName="mt-0"
                    contentClassName="space-y-0"
                />
                <CheckboxFormField
                    control={form.control}
                    name="installmentsAvailable"
                    label="Raty dostępne"
                    className="items-center p-3"
                    checkboxClassName="mt-0"
                    contentClassName="space-y-0"
                />
            </div>
        </CourseOfferSectionForm>
    );
};
