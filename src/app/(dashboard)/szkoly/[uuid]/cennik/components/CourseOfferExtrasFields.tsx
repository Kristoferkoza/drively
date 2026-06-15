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

interface CourseOfferExtraDiscountRulesFieldsProps {
    form: CourseOfferForm;
    extraIndex: number;
}

const CourseOfferExtraDiscountRulesFields = ({
    form,
    extraIndex,
}: CourseOfferExtraDiscountRulesFieldsProps) => {
    const discountRulesFieldName = `extras.${extraIndex}.discountRules` as const;
    const { fields, append, remove } = useFieldArray({
        control: form.control,
        name: discountRulesFieldName,
    });

    return (
        <div className="space-y-2 rounded-lg bg-muted/30 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                    <p className="text-sm font-bold">Progi cenowe</p>
                    <p className="text-muted-foreground text-xs">
                        Niższa cena jednostkowa od wybranej ilości, np. od 10
                        godz. po 150 zł.
                    </p>
                </div>

                <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    onClick={() => append({ minQuantity: 2, unitPrice: 0 })}
                >
                    <Plus className="size-4 shrink-0" aria-hidden="true" />
                    Próg
                </Button>
            </div>

            {fields.length === 0 ? (
                <p className="text-muted-foreground text-xs">
                    Brak progów cenowych dla tego dodatku.
                </p>
            ) : (
                <div className="space-y-2">
                    {fields.map((field, ruleIndex) => (
                        <div
                            key={field.id}
                            className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]"
                        >
                            <InputFormField
                                control={form.control}
                                name={`extras.${extraIndex}.discountRules.${ruleIndex}.minQuantity`}
                                label="Od ilości"
                                showLabel={false}
                                type="number"
                                min={1}
                                max={100}
                                step={1}
                                placeholder="Od ilości"
                            />
                            <InputFormField
                                control={form.control}
                                name={`extras.${extraIndex}.discountRules.${ruleIndex}.unitPrice`}
                                label="Cena jednostkowa"
                                showLabel={false}
                                type="number"
                                min={0}
                                step={1}
                                placeholder="Cena jednostkowa"
                            />
                            <Button
                                type="button"
                                variant="ghost"
                                size="xs"
                                aria-label="Usuń próg cenowy"
                                onClick={() => remove(ruleIndex)}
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
        </div>
    );
};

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
            description="Dodaj jazdy dodatkowe, badania, materiały lub inne usługi doliczane do kursu. Dla dodatków ilościowych ustaw zakres i ewentualne progi cenowe."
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
                <div className="space-y-4">
                    {fields.map((field, index) => (
                        <div
                            key={field.id}
                            className="space-y-4 rounded-lg border p-3"
                        >
                            <input
                                type="hidden"
                                {...form.register(`extras.${index}.uuid`)}
                            />

                            <div className="grid gap-3 lg:grid-cols-[1fr_1fr_120px_100px_auto]">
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
                                    label="Cena bazowa"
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

                            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                                <InputFormField
                                    control={form.control}
                                    name={`extras.${index}.unitLabel`}
                                    label="Jednostka"
                                    placeholder="godz."
                                />
                                <InputFormField
                                    control={form.control}
                                    name={`extras.${index}.minQuantity`}
                                    label="Minimalna ilość"
                                    type="number"
                                    min={1}
                                    max={100}
                                    step={1}
                                />
                                <InputFormField
                                    control={form.control}
                                    name={`extras.${index}.maxQuantity`}
                                    label="Maksymalna ilość"
                                    type="number"
                                    min={1}
                                    max={100}
                                    step={1}
                                />
                                <InputFormField
                                    control={form.control}
                                    name={`extras.${index}.quantityStep`}
                                    label="Krok ilości"
                                    type="number"
                                    min={1}
                                    max={100}
                                    step={1}
                                />
                            </div>

                            <CourseOfferExtraDiscountRulesFields
                                form={form}
                                extraIndex={index}
                            />
                        </div>
                    ))}
                </div>
            )}
        </FormSection>
    );
};
