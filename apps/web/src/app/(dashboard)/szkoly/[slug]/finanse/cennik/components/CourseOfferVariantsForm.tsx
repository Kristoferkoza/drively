'use client';

import { Plus, Trash2 } from 'lucide-react';
import { useFieldArray } from 'react-hook-form';

import {
    CheckboxFormField,
    InputFormField,
    SingleSelectFormField,
} from '@/components/form-fields';
import { Button } from '@/components/ui/button';

import { useFormStateToast } from '@/hooks/use-form-state-toast';
import { useHookFormActionState } from '@/hooks/use-hook-form-action-state';
import { COURSE_VARIANT_TYPE_OPTIONS } from '@/lib/course-variants';

import { updateCourseOfferVariants } from '../lib/actions';
import {
    courseOfferVariantsFormSchema,
    type CourseOfferVariantsFormInput,
} from '../lib/schemas';
import { CourseOfferSectionForm } from './CourseOfferSectionForm';
import { toCourseOfferFormVariant } from './course-offer-defaults';

interface CourseOfferVariantsFormProps {
    defaultFormValues: CourseOfferVariantsFormInput;
    canEdit: boolean;
}

export const CourseOfferVariantsForm = ({
    defaultFormValues,
    canEdit,
}: CourseOfferVariantsFormProps) => {
    const { form, formRef, handleSubmit, state, pending } =
        useHookFormActionState({
            action: updateCourseOfferVariants,
            schema: courseOfferVariantsFormSchema,
            defaultFormValues,
        });
    const { fields, append, remove } = useFieldArray({
        control: form.control,
        name: 'variants',
    });

    useFormStateToast(state);

    return (
        <CourseOfferSectionForm
            title="Warianty kursu"
            description="Tryby tego samego kursu: standardowy, przyspieszony, indywidualny, automat albo tylko praktyka. Każdy ma własną cenę i godziny."
            canEdit={canEdit}
            pending={pending}
            submitLabel="Zapisz warianty"
            form={form}
            formRef={formRef}
            handleSubmit={handleSubmit}
        >
            <div className="space-y-4">
                {canEdit && (
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        icon={Plus}
                        onClick={() =>
                            append({
                                ...toCourseOfferFormVariant(),
                                name: '',
                                isDefault: fields.length === 0,
                                sortOrder: fields.length,
                            })
                        }
                    >
                        Dodaj wariant
                    </Button>
                )}
                {fields.length === 0 ? (
                    <div className="text-muted-foreground rounded-lg border border-dashed p-4 text-sm">
                        Brak wariantów. Powstanie jeden domyślny, wyliczony z
                        ceny bazowej, ale warto dodać realne tryby kursu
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
                                        checkboxClassName="mt-0"
                                        contentClassName="space-y-0"
                                    />
                                    <CheckboxFormField
                                        control={form.control}
                                        name={`variants.${index}.acceptsEnrollments`}
                                        label="Przyjmuje zapisy"
                                        checkboxClassName="mt-0"
                                        contentClassName="space-y-0"
                                    />
                                    <CheckboxFormField
                                        control={form.control}
                                        name={`variants.${index}.isActive`}
                                        label="Aktywny"
                                        checkboxClassName="mt-0"
                                        contentClassName="space-y-0"
                                    />
                                    {canEdit && (
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="xs"
                                            icon={Trash2}
                                            aria-label="Usuń wariant"
                                            onClick={() => remove(index)}
                                        ></Button>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </CourseOfferSectionForm>
    );
};
