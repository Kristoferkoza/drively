import { Plus, Trash2 } from 'lucide-react';
import type { UseFormReturn } from 'react-hook-form';
import { useFieldArray } from 'react-hook-form';

import { FormSection } from '@/components/form-controls';
import {
    CheckboxFormField,
    InputFormField,
    SingleSelectFormField,
} from '@/components/form-fields';
import { Button } from '@/components/ui/button';

import { COURSE_VARIANT_TYPE_OPTIONS } from '@/lib/course-variants';

import type { CourseOfferFormData, CourseOfferFormInput } from '../lib/schemas';
import { toCourseOfferFormVariant } from './course-offer-defaults';

type CourseOfferForm = UseFormReturn<
    CourseOfferFormInput,
    unknown,
    CourseOfferFormData
>;

interface CourseOfferVariantsFieldsProps {
    form: CourseOfferForm;
}

export const CourseOfferVariantsFields = ({
    form,
}: CourseOfferVariantsFieldsProps) => {
    const { fields, append, remove } = useFieldArray({
        control: form.control,
        name: 'variants',
    });

    return (
        <FormSection
            title="Warianty kursu"
            description={
                'Dodaj tryby takie jak standardowy, przyspieszony, indywidualny, automat lub tylko praktyka.'
            }
            headerAction={
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                        append({
                            ...toCourseOfferFormVariant(),
                            name: '',
                            isDefault: fields.length === 0,
                            sortOrder: fields.length,
                        })
                    }
                >
                    <Plus className="size-4 shrink-0" aria-hidden="true" />
                    Wariant
                </Button>
            }
        >
            {fields.length === 0 ? (
                <div className="text-muted-foreground rounded-lg border border-dashed p-4 text-sm">
                    Brak wariantów. Backend utworzy domyślny wariant na
                    podstawie ceny bazowej, ale warto dodać realne tryby kursu
                    widoczne w cenniku szkoły.
                </div>
            ) : (
                <div className="space-y-4">
                    {fields.map((field, index) => (
                        <div
                            key={field.id}
                            className="space-y-3 rounded-lg border p-3"
                        >
                            <input
                                type="hidden"
                                {...form.register(`variants.${index}.uuid`)}
                            />

                            <div className="grid gap-3 sm:grid-cols-[1fr_1fr_120px]">
                                <SingleSelectFormField
                                    control={form.control}
                                    name={`variants.${index}.variantType`}
                                    label="Tryb kursu"
                                    options={COURSE_VARIANT_TYPE_OPTIONS}
                                    showClearOption={false}
                                />
                                <InputFormField
                                    control={form.control}
                                    name={`variants.${index}.name`}
                                    label="Nazwa wariantu"
                                    placeholder="np. Kurs B ekspresowy"
                                />
                                <InputFormField
                                    control={form.control}
                                    name={`variants.${index}.price`}
                                    label="Cena"
                                    type="number"
                                    min={0}
                                    step={1}
                                />
                            </div>

                            <InputFormField
                                control={form.control}
                                name={`variants.${index}.description`}
                                label="Opis wariantu"
                                placeholder="np. jazdy 3-5 razy w tygodniu"
                            />

                            <div className="grid gap-3 sm:grid-cols-[1fr_1fr_100px]">
                                <InputFormField
                                    control={form.control}
                                    name={`variants.${index}.theoryHours`}
                                    label="Teoria"
                                    type="number"
                                    min={0}
                                    step={1}
                                />
                                <InputFormField
                                    control={form.control}
                                    name={`variants.${index}.practiceHours`}
                                    label="Praktyka"
                                    type="number"
                                    min={0}
                                    step={1}
                                />
                                <InputFormField
                                    control={form.control}
                                    name={`variants.${index}.sortOrder`}
                                    label="Kolejność"
                                    type="number"
                                    min={0}
                                    step={1}
                                />
                            </div>

                            <div className="grid gap-3 sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-center">
                                <CheckboxFormField
                                    control={form.control}
                                    name={`variants.${index}.isDefault`}
                                    label="Domyślny"
                                    className="items-center border-0 p-0 shadow-none"
                                    checkboxClassName="mt-0"
                                    contentClassName="space-y-0"
                                />
                                <CheckboxFormField
                                    control={form.control}
                                    name={`variants.${index}.acceptsEnrollments`}
                                    label="Przyjmuje zapisy"
                                    className="items-center border-0 p-0 shadow-none"
                                    checkboxClassName="mt-0"
                                    contentClassName="space-y-0"
                                />
                                <CheckboxFormField
                                    control={form.control}
                                    name={`variants.${index}.isActive`}
                                    label="Aktywny"
                                    className="items-center border-0 p-0 shadow-none"
                                    checkboxClassName="mt-0"
                                    contentClassName="space-y-0"
                                />
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="xs"
                                    aria-label="Usuń wariant"
                                    onClick={() => remove(index)}
                                >
                                    <Trash2
                                        className="size-4 shrink-0"
                                        aria-hidden="true"
                                    />
                                </Button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </FormSection>
    );
};
