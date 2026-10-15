import type { Control } from 'react-hook-form';
import type { z } from 'zod';

import { FormSection } from '@/components/form-controls';
import {
    DatePickerFormField,
    InputFormField,
    SearchableSelectFormField,
    SingleSelectFormField,
    TextareaFormField,
} from '@/components/form-fields';

import type { LicenseCategory } from '@/lib/category';

import type { SchoolDetails } from '../../../lib/schemas';
import type {
    SchoolVehicleFormInput,
    schoolVehicleFormSchema,
} from '../../lib/schemas';
import {
    getVehicleLicenseCategoryOptions,
    transmissionOptions,
    vehicleStatusOptions,
} from './vehicle-form-options';

type SchoolVehicleFormValues = z.input<typeof schoolVehicleFormSchema>;

interface VehicleFormFieldsProps {
    categories: LicenseCategory[];
    control: Control<SchoolVehicleFormValues, unknown, SchoolVehicleFormInput>;
    // The branches this office has to choose between, empty when there
    // is nothing to ask (one branch, or an edit, which never moves a vehicle).
    branchChoices: SchoolDetails['branchChoices'];
}

export const VehicleFormFields = ({
    categories,
    control,
    branchChoices,
}: VehicleFormFieldsProps) => (
    <>
        <FormSection title="Pojazd">
            <div className="grid gap-4 sm:grid-cols-2">
                <InputFormField
                    control={control}
                    name="brand"
                    label="Marka"
                    placeholder="np. Toyota"
                    required
                />

                <InputFormField
                    control={control}
                    name="model"
                    label="Model"
                    placeholder="np. Yaris"
                    required
                />

                <InputFormField
                    control={control}
                    name="year"
                    label="Rocznik"
                    type="number"
                    min={1950}
                    max={2100}
                    required
                />

                <InputFormField
                    control={control}
                    name="registrationNumber"
                    label="Numer rejestracyjny"
                    placeholder="np. KR 123AB"
                    required
                />

                {branchChoices.length > 0 && (
                    <SearchableSelectFormField
                        control={control}
                        name="branchUuid"
                        label="Oddział"
                        description="Pracujesz w kilku oddziałach, więc wskaż, do którego trafi pojazd."
                        options={branchChoices.map((branch) => ({
                            value: branch.uuid,
                            label: branch.name,
                        }))}
                        placeholder="Wybierz oddział"
                        searchPlaceholder="Szukaj oddziału"
                        emptyText="Nie znaleźliśmy takiego oddziału."
                        showClearOption={false}
                    />
                )}

                <SingleSelectFormField
                    control={control}
                    name="licenseCategory"
                    label="Kategoria prawa jazdy"
                    options={getVehicleLicenseCategoryOptions(categories)}
                    showClearOption={false}
                />

                <SingleSelectFormField
                    control={control}
                    name="transmission"
                    label="Skrzynia biegów"
                    options={transmissionOptions}
                    showClearOption={false}
                />

                <SingleSelectFormField
                    control={control}
                    name="status"
                    label="Status"
                    options={vehicleStatusOptions}
                    showClearOption={false}
                />
            </div>
        </FormSection>

        <FormSection
            title="Terminy techniczne i serwis"
            description="Pola opcjonalne. Pojazd zapiszesz bez nich."
        >
            <div className="grid gap-4 sm:grid-cols-2">
                <DatePickerFormField
                    control={control}
                    name="inspectionValidUntil"
                    label="Przegląd ważny do"
                    placeholder="Wybierz datę przeglądu"
                />

                <DatePickerFormField
                    control={control}
                    name="insuranceValidUntil"
                    label="OC ważne do"
                    placeholder="Wybierz datę OC"
                />

                <DatePickerFormField
                    control={control}
                    name="autocascoValidUntil"
                    label="AC (autocasco) ważne do"
                    placeholder="Wybierz datę AC"
                />
            </div>

            <TextareaFormField
                control={control}
                name="serviceNotes"
                label="Notatki serwisowe"
                placeholder="np. Najbliższy serwis, uwagi techniczne, historia napraw."
            />
        </FormSection>
    </>
);
