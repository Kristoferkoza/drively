import { useEffect } from 'react';

import type { UseFormReturn } from 'react-hook-form';

import {
    InputFormField,
    SingleSelectFormField,
} from '@/components/form-fields';

import type { LicenseCategory } from '@/lib/category';

import type { CourseOfferFormData, CourseOfferFormInput } from '../lib/schemas';

type CourseOfferForm = UseFormReturn<
    CourseOfferFormInput,
    unknown,
    CourseOfferFormData
>;

interface CourseOfferBaseFieldsProps {
    form: CourseOfferForm;
    categories: LicenseCategory[];
    isEditing: boolean;
    /** Seats already held by courses that have not ended. */
    takenSeats?: number;
}

export const CourseOfferBaseFields = ({
    form,
    categories,
    isEditing,
    takenSeats,
}: CourseOfferBaseFieldsProps) => {
    // A new offer follows the chosen category's regulation minimum; an edit keeps what was agreed.
    useEffect(() => {
        if (isEditing) return;
        const subscription = form.watch((values, { name }) => {
            if (name !== 'category') return;
            const category = categories.find(
                (item) => item.code === values.category,
            );
            if (!category) return;
            form.setValue('theoryHours', category.minimumTheoryHours);
            form.setValue('practiceHours', category.minimumPracticeHours);
        });
        return () => subscription.unsubscribe();
    }, [categories, form, isEditing]);

    return (
        <>
            <div className="grid gap-4 sm:grid-cols-2">
                <SingleSelectFormField
                    control={form.control}
                    name="category"
                    label="Kategoria"
                    options={categories.map((category) => ({
                        value: category.code,
                        label: `${category.code} · ${category.description}`,
                    }))}
                    showClearOption={false}
                />

                <InputFormField
                    control={form.control}
                    name="name"
                    label="Nazwa oferty"
                    placeholder="np. Kurs podstawowy kat. B"
                />

                <InputFormField
                    control={form.control}
                    name="basePrice"
                    label="Cena bazowa (zł)"
                    type="number"
                    min={1}
                    step={1}
                />

                <div className="grid grid-cols-2 gap-3">
                    <InputFormField
                        control={form.control}
                        name="theoryHours"
                        label="Teoria"
                        type="number"
                        min={0}
                        step={1}
                    />
                    <InputFormField
                        control={form.control}
                        name="practiceHours"
                        label="Praktyka"
                        type="number"
                        min={0}
                        step={1}
                    />
                </div>

                <InputFormField
                    control={form.control}
                    name="seatCapacity"
                    label="Liczba miejsc"
                    type="number"
                    min={1}
                    step={1}
                    placeholder="Bez limitu"
                    description={
                        isEditing && takenSeats !== undefined
                            ? `Zostaw puste, jeśli nie ograniczasz zapisów. Zajęte teraz: ${takenSeats}.`
                            : 'Zostaw puste, jeśli nie ograniczasz zapisów.'
                    }
                />
            </div>
        </>
    );
};
