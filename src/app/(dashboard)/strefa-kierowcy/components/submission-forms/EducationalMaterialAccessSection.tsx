'use client';

import { useFormContext } from 'react-hook-form';

import { FormSection } from '@/components/form-controls';
import {
    CheckboxFormField,
    InputFormField,
    SingleSelectFormField,
} from '@/components/form-fields';

import type { EducationalMaterialSubmissionFormData } from '../../lib/schemas';
import {
    DRIVER_ZONE_COMMERCIAL_LABEL_OPTIONS,
    DRIVER_ZONE_MATERIAL_PRICE_TYPE_OPTIONS,
} from '../../lib/utils';

export const EducationalMaterialAccessSection = () => {
    const { control } = useFormContext<EducationalMaterialSubmissionFormData>();

    return (
        <FormSection
            title="Dostępność i oznaczenia"
            description="Oddziel darmowe materiały od płatnych ofert i oznacz treści partnerskie."
        >
            <div className="grid gap-4 md:grid-cols-2">
                <SingleSelectFormField
                    control={control}
                    name="priceType"
                    label="Dostępność cenowa"
                    placeholder="Wybierz dostępność"
                    options={DRIVER_ZONE_MATERIAL_PRICE_TYPE_OPTIONS}
                />
                <SingleSelectFormField
                    control={control}
                    name="commercialLabel"
                    label="Oznaczenie komercyjne"
                    placeholder="Brak oznaczenia"
                    options={DRIVER_ZONE_COMMERCIAL_LABEL_OPTIONS}
                />
                <InputFormField
                    control={control}
                    name="priceAmount"
                    label="Cena"
                    placeholder="Np. 29.00"
                    type="number"
                    min={0}
                    step="0.01"
                />
                <InputFormField
                    control={control}
                    name="priceCurrency"
                    label="Waluta"
                    placeholder="PLN"
                    maxLength={3}
                />
                <InputFormField
                    control={control}
                    name="purchaseUrl"
                    label="Link do zakupu lub oferty"
                    placeholder="https://..."
                    className="md:col-span-2"
                    inputMode="url"
                />
                <CheckboxFormField
                    control={control}
                    name="isDrivelyIntermediated"
                    label="Zakup lub kontakt obsługiwany przez Drivingo"
                    className="md:col-span-2"
                />
            </div>
        </FormSection>
    );
};
