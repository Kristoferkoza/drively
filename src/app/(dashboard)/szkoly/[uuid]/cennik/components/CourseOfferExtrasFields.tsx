import { Plus, Trash2 } from 'lucide-react';
import type { UseFormReturn } from 'react-hook-form';
import { useFieldArray } from 'react-hook-form';

import { FormSection } from '@/components/form-controls';
import { CheckboxFormField, InputFormField } from '@/components/form-fields';
import { Button } from '@/components/ui/button';

import type { CourseOfferFormData, CourseOfferFormInput } from '../lib/schemas';
import { toCourseOfferFormExtra } from './course-offer-defaults';

type CourseOfferForm = UseFormReturn<
    CourseOfferFormInput,
    unknown,
    CourseOfferFormData
>;

interface CourseOfferExtrasFieldsProps {
    form: CourseOfferForm;
}

export const CourseOfferExtrasFields = ({
    form,
}: CourseOfferExtrasFieldsProps) => {
    const { fields, append, remove } = useFieldArray({
        control: form.control,
        name: 'extras',
    });

    return (
        <FormSection
            title="Dodatki kursu"
            description="Dodaj jazdy dodatkowe, badania, materiały lub inne usługi doliczane do kursu."
            headerAction={
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => append(toCourseOfferFormExtra())}
                >
                    <Plus className="size-4 shrink-0" aria-hidden="true" />
                    Dodatek
                </Button>
            }
        >
            {fields.length === 0 ? (
                <div className="text-muted-foreground rounded-lg border border-dashed p-4 text-sm">
                    Brak dodatków w tej ofercie.
                </div>
            ) : (
                <div className="space-y-3">
                    {fields.map((field, index) => (
                        <div
                            key={field.id}
                            className="grid gap-3 rounded-lg border p-3 sm:grid-cols-[1fr_1fr_120px_100px_auto]"
                        >
                            <input
                                type="hidden"
                                {...form.register(`extras.${index}.uuid`)}
                            />
                            <InputFormField
                                control={form.control}
                                name={`extras.${index}.name`}
                                label="Nazwa dodatku"
                                showLabel={false}
                                placeholder="Nazwa dodatku"
                            />
                            <InputFormField
                                control={form.control}
                                name={`extras.${index}.description`}
                                label="Opis dodatku"
                                showLabel={false}
                                placeholder="Opis"
                            />
                            <InputFormField
                                control={form.control}
                                name={`extras.${index}.price`}
                                label="Cena dodatku"
                                showLabel={false}
                                type="number"
                                min={0}
                                step={1}
                                placeholder="Cena"
                            />
                            <CheckboxFormField
                                control={form.control}
                                name={`extras.${index}.isActive`}
                                label="Aktywny"
                                className="items-center border-0 p-0 shadow-none"
                                checkboxClassName="mt-0"
                                contentClassName="space-y-0"
                            />
                            <Button
                                type="button"
                                variant="ghost"
                                size="xs"
                                aria-label="Usuń dodatek"
                                onClick={() => remove(index)}
                            >
                                <Trash2
                                    className="size-4 shrink-0"
                                    aria-hidden="true"
                                />
                            </Button>
                        </div>
                    ))}
                </div>
            )}
        </FormSection>
    );
};
