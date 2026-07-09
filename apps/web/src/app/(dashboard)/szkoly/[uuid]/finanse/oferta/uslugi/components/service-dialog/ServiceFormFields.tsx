import { Plus, Trash2 } from 'lucide-react';
import type { UseFormReturn } from 'react-hook-form';
import { useFieldArray } from 'react-hook-form';

import { FormSection } from '@/components/form-controls';
import {
    CheckboxFormField,
    InputFormField,
    MultiSelectFormField,
    SingleSelectFormField,
    TextareaFormField,
} from '@/components/form-fields';
import { Button } from '@/components/ui/button';

import type { LicenseCategory } from '@/lib/category';

import {
    SCHOOL_SERVICE_FULFILLMENT_OPTIONS,
    SCHOOL_SERVICE_TYPE_OPTIONS,
} from '../../lib/constants';
import type {
    SchoolServiceFormData,
    SchoolServiceFormInput,
} from '../../lib/schemas';
import { toSchoolServiceDiscountRule } from './serviceFormDefaults';

type SchoolServiceForm = UseFormReturn<
    SchoolServiceFormInput,
    unknown,
    SchoolServiceFormData
>;

type DiscountRulesFieldName =
    | 'courseAddonDiscountRules'
    | 'standaloneDiscountRules';

interface ServiceFormFieldsProps {
    form: SchoolServiceForm;
    categories: LicenseCategory[];
    isEditing: boolean;
}

interface ServiceDiscountRulesFieldsProps {
    form: SchoolServiceForm;
    fieldName: DiscountRulesFieldName;
    title: string;
    description: string;
}

const ServiceDiscountRulesFields = ({
    form,
    fieldName,
    title,
    description,
}: ServiceDiscountRulesFieldsProps) => {
    const { fields, append, remove } = useFieldArray({
        control: form.control,
        name: fieldName,
    });

    return (
        <div className="bg-muted/30 space-y-2 rounded-lg p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                    <p className="text-sm font-bold">{title}</p>
                    <p className="text-muted-foreground text-xs">
                        {description}
                    </p>
                </div>

                <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    onClick={() => append(toSchoolServiceDiscountRule())}
                >
                    <Plus className="size-4 shrink-0" aria-hidden="true" />
                    Próg
                </Button>
            </div>

            {fields.length === 0 ? (
                <p className="text-muted-foreground text-xs">
                    Brak progów cenowych w tym kontekście.
                </p>
            ) : (
                <div className="space-y-2">
                    {fields.map((field, index) => (
                        <div
                            key={field.id}
                            className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]"
                        >
                            <InputFormField
                                control={form.control}
                                name={
                                    `${fieldName}.${index}.minQuantity` as const
                                }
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
                                name={
                                    `${fieldName}.${index}.unitPrice` as const
                                }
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
        </div>
    );
};

export const ServiceFormFields = ({
    form,
    categories,
    isEditing,
}: ServiceFormFieldsProps) => (
    <>
        <input type="hidden" {...form.register('schoolUuid')} />
        {isEditing && <input type="hidden" {...form.register('serviceUuid')} />}

        <FormSection
            title="Podstawowe informacje"
            description="Określ, czym jest usługa i dla których kategorii prawa jazdy ma być dostępna. Brak kategorii oznacza usługę ogólną."
        >
            <div className="grid gap-4 sm:grid-cols-2">
                <InputFormField
                    control={form.control}
                    name="name"
                    label="Nazwa usługi"
                    placeholder="np. Jazdy doszkalające"
                />
                <InputFormField
                    control={form.control}
                    name="sortOrder"
                    label="Kolejność"
                    type="number"
                    min={0}
                    step={1}
                />
                <SingleSelectFormField
                    control={form.control}
                    name="serviceType"
                    label="Typ usługi"
                    options={SCHOOL_SERVICE_TYPE_OPTIONS}
                    showClearOption={false}
                />
                <SingleSelectFormField
                    control={form.control}
                    name="fulfillmentType"
                    label="Sposób realizacji"
                    options={SCHOOL_SERVICE_FULFILLMENT_OPTIONS}
                    showClearOption={false}
                />
            </div>

            <MultiSelectFormField
                control={form.control}
                name="categories"
                label="Kategorie prawa jazdy"
                placeholder="Wszystkie kategorie"
                options={categories.map((category) => ({
                    value: category.code,
                    label: `${category.code} · ${category.description}`,
                }))}
                maxItemsDisplayed={2}
            />

            <TextareaFormField
                control={form.control}
                name="description"
                label="Opis"
                rows={3}
                placeholder="Krótki opis widoczny w panelu i później w publicznej ofercie."
            />
        </FormSection>

        <FormSection
            title="Dostępność i ceny"
            description="Ustaw osobne ceny dla dodatku kupowanego z kursem oraz usługi kupowanej samodzielnie."
        >
            <div className="grid gap-3 sm:grid-cols-3">
                <CheckboxFormField
                    control={form.control}
                    name="availableAsCourseAddon"
                    label="Dodatek do kursu"
                    className="items-center p-3"
                    checkboxClassName="mt-0"
                    contentClassName="space-y-0"
                />
                <CheckboxFormField
                    control={form.control}
                    name="availableStandalone"
                    label="Sprzedaż osobna"
                    className="items-center p-3"
                    checkboxClassName="mt-0"
                    contentClassName="space-y-0"
                />
                <CheckboxFormField
                    control={form.control}
                    name="isActive"
                    label="Usługa aktywna"
                    className="items-center p-3"
                    checkboxClassName="mt-0"
                    contentClassName="space-y-0"
                />
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                <InputFormField
                    control={form.control}
                    name="courseAddonPrice"
                    label="Cena z kursem"
                    type="number"
                    min={0}
                    step={1}
                />
                <InputFormField
                    control={form.control}
                    name="standalonePrice"
                    label="Cena osobno"
                    type="number"
                    min={0}
                    step={1}
                />
                <InputFormField
                    control={form.control}
                    name="unitLabel"
                    label="Jednostka"
                    placeholder="godz."
                />
                <InputFormField
                    control={form.control}
                    name="minQuantity"
                    label="Min. ilość"
                    type="number"
                    min={1}
                    max={100}
                    step={1}
                />
                <InputFormField
                    control={form.control}
                    name="maxQuantity"
                    label="Maks. ilość"
                    type="number"
                    min={1}
                    max={100}
                    step={1}
                />
            </div>
        </FormSection>

        <FormSection
            title="Progi cenowe"
            description="Dodaj rabaty ilościowe osobno dla zakupu z kursem i osobno dla samodzielnej sprzedaży."
        >
            <div className="grid gap-4 lg:grid-cols-2">
                <ServiceDiscountRulesFields
                    form={form}
                    fieldName="courseAddonDiscountRules"
                    title="Zakup z kursem"
                    description="Niższa cena jednostkowa przy wyborze większej ilości podczas zakupu kursu."
                />
                <ServiceDiscountRulesFields
                    form={form}
                    fieldName="standaloneDiscountRules"
                    title="Sprzedaż osobna"
                    description="Niższa cena jednostkowa przy samodzielnym zakupie usługi."
                />
            </div>
        </FormSection>
    </>
);
