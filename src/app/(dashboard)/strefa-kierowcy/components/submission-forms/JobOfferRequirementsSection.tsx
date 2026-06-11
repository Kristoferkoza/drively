'use client';

import { useFormContext } from 'react-hook-form';

import { FormSection } from '@/components/form-controls';
import {
    SingleSelectFormField,
    TextareaFormField,
} from '@/components/form-fields';

import type { JobOfferSubmissionFormData } from '../../lib/schemas';
import { JOB_EXPERIENCE_LEVEL_OPTIONS } from './jobOfferOptions';

export const JobOfferRequirementsSection = () => {
    const { control } = useFormContext<JobOfferSubmissionFormData>();

    return (
        <FormSection
            title="Wymagania i obowiązki"
            description={
                'Rozdzielenie wymagań i obowiązków ułatwia porównywanie ' +
                'ofert oraz późniejszą moderację.'
            }
        >
            <div className="grid gap-4 md:grid-cols-2">
                <SingleSelectFormField
                    control={control}
                    name="jobExperienceLevel"
                    label="Wymagane doświadczenie"
                    placeholder="Wybierz poziom doświadczenia"
                    options={JOB_EXPERIENCE_LEVEL_OPTIONS}
                    className="md:col-span-2"
                />
                <TextareaFormField
                    control={control}
                    name="jobRequirements"
                    label="Wymagania"
                    placeholder={
                        'Np. prawo jazdy, doświadczenie, badania, kod 95, ' +
                        'karta kierowcy, języki.'
                    }
                    textareaClassName="min-h-36"
                />
                <TextareaFormField
                    control={control}
                    name="jobResponsibilities"
                    label="Obowiązki"
                    placeholder={
                        'Np. dostawy miejskie, przewóz osób, kontakt z klientem, ' +
                        'rozliczanie tras.'
                    }
                    textareaClassName="min-h-36"
                />
                <TextareaFormField
                    control={control}
                    name="jobBenefits"
                    label="Benefity i wsparcie"
                    description="Opcjonalnie: wdrożenie, narzędzia pracy, premia, szkolenia."
                    placeholder={
                        'Np. szkolenie wdrożeniowe, samochód służbowy, telefon, ' +
                        'premia za terminowość.'
                    }
                    className="md:col-span-2"
                    textareaClassName="min-h-28"
                />
            </div>
        </FormSection>
    );
};
