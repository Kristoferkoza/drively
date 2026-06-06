import type { UseFormReturn } from 'react-hook-form';

import { CheckboxFormField } from '@/components/form-fields';

import type {
    CourseOfferFormData,
    CourseOfferFormInput,
} from '../lib/schemas';

type CourseOfferForm = UseFormReturn<
    CourseOfferFormInput,
    unknown,
    CourseOfferFormData
>;

interface CourseOfferFlagsFieldsProps {
    form: CourseOfferForm;
}

export const CourseOfferFlagsFields = ({ form }: CourseOfferFlagsFieldsProps) => (
    <div className="grid gap-3 sm:grid-cols-3">
        <CheckboxFormField
            control={form.control}
            name="installmentsAvailable"
            label="Raty dostępne"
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
            name="isActive"
            label="Oferta aktywna"
            className="items-center p-3"
            checkboxClassName="mt-0"
            contentClassName="space-y-0"
        />
    </div>
);
