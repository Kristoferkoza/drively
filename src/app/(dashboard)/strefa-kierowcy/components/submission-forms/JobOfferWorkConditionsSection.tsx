'use client';

import { useFormContext } from 'react-hook-form';

import { FormSection } from '@/components/form-controls';
import {
    CheckboxFormField,
    InputFormField,
    SingleSelectFormField,
} from '@/components/form-fields';
import type { SelectOption } from '@/components/select';

import type { JobOfferSubmissionFormData } from '../../lib/schemas';
import {
    JOB_CONTRACT_TYPE_OPTIONS,
    JOB_OFFER_TYPE_OPTIONS,
    JOB_WORK_MODE_OPTIONS,
} from './jobOfferOptions';

interface JobOfferWorkConditionsSectionProps {
    licenseCategoryOptions: SelectOption[];
}

export const JobOfferWorkConditionsSection = ({
    licenseCategoryOptions,
}: JobOfferWorkConditionsSectionProps) => {
    const { control } = useFormContext<JobOfferSubmissionFormData>();

    return (
        <FormSection
            title="Warunki pracy"
            description={
                'Te pola będą widoczne przy ofercie i pomagają szybko ' +
                'ocenić dopasowanie ogłoszenia.'
            }
        >
            <div className="grid gap-4 md:grid-cols-2">
                <InputFormField
                    control={control}
                    name="city"
                    label="Lokalizacja"
                    placeholder="Np. Warszawa"
                    maxLength={120}
                />
                <SingleSelectFormField
                    control={control}
                    name="licenseCategory"
                    label="Wymagana kategoria prawa jazdy"
                    placeholder="Wybierz kategorię"
                    options={licenseCategoryOptions}
                />
                <SingleSelectFormField
                    control={control}
                    name="jobOfferType"
                    label="Typ pracy"
                    placeholder="Wybierz typ pracy"
                    options={JOB_OFFER_TYPE_OPTIONS}
                />
                <SingleSelectFormField
                    control={control}
                    name="jobContractType"
                    label="Typ umowy"
                    placeholder="Wybierz typ umowy"
                    options={JOB_CONTRACT_TYPE_OPTIONS}
                />
                <SingleSelectFormField
                    control={control}
                    name="jobWorkMode"
                    label="Tryb pracy"
                    placeholder="Wybierz tryb"
                    options={JOB_WORK_MODE_OPTIONS}
                />
                <InputFormField
                    control={control}
                    name="jobWorkSystem"
                    label="System pracy"
                    placeholder="Np. codziennie w domu, 2/1, weekendy"
                    maxLength={120}
                />
                <InputFormField
                    control={control}
                    name="jobSalary"
                    label="Wynagrodzenie"
                    description={
                        'Podaj widoczny opis wynagrodzenia albo wpisz ' +
                        '„Nie podano”.'
                    }
                    placeholder="Np. 6 000-8 000 PLN brutto / mies."
                    className="md:col-span-2"
                    maxLength={120}
                />
                <InputFormField
                    control={control}
                    name="jobSalaryMin"
                    label="Wynagrodzenie od"
                    description="Opcjonalna kwota do filtrowania ofert."
                    placeholder="Np. 6000"
                    type="number"
                    min="0"
                    inputMode="numeric"
                />
                <InputFormField
                    control={control}
                    name="jobSalaryMax"
                    label="Wynagrodzenie do"
                    description="Zostaw puste, jeśli firma nie podaje widełek."
                    placeholder="Np. 8000"
                    type="number"
                    min="0"
                    inputMode="numeric"
                />
                <InputFormField
                    control={control}
                    name="jobApplicationDeadline"
                    label="Termin aplikowania"
                    description="Opcjonalna data widoczna przy ofercie."
                    type="date"
                />
                <CheckboxFormField
                    control={control}
                    name="isRemoteRecruitment"
                    label="Rekrutacja może odbyć się zdalnie"
                    className="items-start pt-6"
                />
            </div>
        </FormSection>
    );
};
