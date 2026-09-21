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
import { toSchoolServiceDiscountRule } from './service-form-defaults';

type SchoolServiceForm = UseFormReturn<
    SchoolServiceFormInput,
    unknown,
    SchoolServiceFormData
>;

type DiscountRulesFieldName =
    'courseAddonDiscountRules' | 'standaloneDiscountRules';

interface ServiceFormFieldsProps {
    form: SchoolServiceForm;
    categories: LicenseCategory[];
    isEditing: boolean;
}

interface ServiceSalesContextFieldsProps {
    form: SchoolServiceForm;
    availableName: 'availableAsCourseAddon' | 'availableStandalone';
    availableLabel: string;
    priceName: 'courseAddonPrice' | 'standalonePrice';
    priceLabel: string;
    rulesName: DiscountRulesFieldName;
}

// One way of selling the service: its switch, its price and its quantity tiers.
const ServiceSalesContextFields = ({
    form,
    availableName,
    availableLabel,
    priceName,
    priceLabel,
    rulesName,
}: ServiceSalesContextFieldsProps) => {
    const { fields, append, remove } = useFieldArray({
        control: form.control,
        name: rulesName,
    });

    return (
        <div className="bg-muted/30 space-y-3 rounded-lg p-3">
            <div className="flex items-center justify-between gap-2">
                <CheckboxFormField
                    control={form.control}
                    name={availableName}
                    label={availableLabel}
                    labelClassName="font-bold"
                    checkboxClassName="mt-0"
                    contentClassName="space-y-0"
                />
                <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    icon={Plus}
                    onClick={() => append(toSchoolServiceDiscountRule())}
                >
                    Próg
                </Button>
            </div>
            <InputFormField
                control={form.control}
                name={priceName}
                label={priceLabel}
                type="number"
                min={0}
                step={1}
            />
            {fields.length === 0 ? (
                <p className="text-muted-foreground text-xs">
                    Brak progów ilościowych: każda sztuka kosztuje tyle samo.
                </p>
            ) : (
                <div className="space-y-2">
                    <p className="text-muted-foreground grid grid-cols-[1fr_1fr_2rem] gap-2 text-xs">
                        <span>Od ilości</span>
                        <span>Cena za sztukę</span>
                    </p>
                    {/* Two tiers show and the rest scroll; `relative` keeps the rows' hidden labels from stretching the dialog. */}
                    <div className="relative -mx-1 max-h-24 space-y-2 overflow-y-auto p-1">
                        {fields.map((field, index) => (
                            <div
                                key={field.id}
                                className="grid grid-cols-[1fr_1fr_auto] gap-2"
                            >
                                <InputFormField
                                    control={form.control}
                                    name={
                                        `${rulesName}.${index}.minQuantity` as const
                                    }
                                    label="Od ilości"
                                    showLabel={false}
                                    type="number"
                                    min={1}
                                    max={100}
                                    step={1}
                                    placeholder="Od ilości"
                                    inputClassName="h-10 max-sm:h-12"
                                />
                                <InputFormField
                                    control={form.control}
                                    name={
                                        `${rulesName}.${index}.unitPrice` as const
                                    }
                                    label="Cena jednostkowa"
                                    showLabel={false}
                                    type="number"
                                    min={0}
                                    step={1}
                                    placeholder="Cena jednostkowa"
                                    inputClassName="h-10 max-sm:h-12"
                                />
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="xs"
                                    icon={Trash2}
                                    aria-label="Usuń próg cenowy"
                                    onClick={() => remove(index)}
                                ></Button>
                            </div>
                        ))}
                    </div>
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
        <input type="hidden" {...form.register('schoolSlug')} />
        {isEditing && <input type="hidden" {...form.register('serviceUuid')} />}

        <FormSection title="Podstawowe informacje">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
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

            <div className="grid gap-4 sm:grid-cols-2">
                <MultiSelectFormField
                    control={form.control}
                    name="categories"
                    label="Kategorie prawa jazdy"
                    placeholder="Wszystkie kategorie"
                    description="Bez kategorii usługa jest ogólna."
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
                    rows={2}
                    placeholder="Krótki opis widoczny w panelu i później w publicznej ofercie."
                />
            </div>
        </FormSection>

        <FormSection title="Sprzedaż i ceny">
            <div className="grid gap-4 lg:grid-cols-3">
                <ServiceSalesContextFields
                    form={form}
                    availableName="availableAsCourseAddon"
                    availableLabel="Dodatek do kursu"
                    priceName="courseAddonPrice"
                    priceLabel="Cena z kursem"
                    rulesName="courseAddonDiscountRules"
                />
                <ServiceSalesContextFields
                    form={form}
                    availableName="availableStandalone"
                    availableLabel="Sprzedaż osobna"
                    priceName="standalonePrice"
                    priceLabel="Cena osobno"
                    rulesName="standaloneDiscountRules"
                />
                {/* What both ways of selling share, beside them rather than below. */}
                <div className="grid content-start gap-4 sm:grid-cols-2">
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
                    <CheckboxFormField
                        control={form.control}
                        name="isActive"
                        label="Usługa aktywna"
                        className="items-center p-3"
                        checkboxClassName="mt-0"
                        contentClassName="space-y-0"
                    />
                </div>
            </div>
        </FormSection>
    </>
);
