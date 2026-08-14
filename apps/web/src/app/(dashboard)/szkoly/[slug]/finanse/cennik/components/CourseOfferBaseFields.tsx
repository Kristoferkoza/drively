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
    /** Seats already held by courses that have not ended (L26-MKT-04). */
    takenSeats?: number;
}

export const CourseOfferBaseFields = ({
    form,
    categories,
    isEditing,
    takenSeats,
}: CourseOfferBaseFieldsProps) => (
    <>
        <input type="hidden" {...form.register('schoolSlug')} />
        {isEditing && <input type="hidden" {...form.register('offerUuid')} />}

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
                label="Cena bazowa"
                type="number"
                min={0}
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
