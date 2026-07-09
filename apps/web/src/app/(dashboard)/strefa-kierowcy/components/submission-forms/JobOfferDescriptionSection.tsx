'use client';

import { useFormContext } from 'react-hook-form';

import { FormSection } from '@/components/form-controls';
import { InputFormField, TextareaFormField } from '@/components/form-fields';

import type { JobOfferSubmissionFormData } from '../../lib/schemas';

export const JobOfferDescriptionSection = () => {
    const { control } = useFormContext<JobOfferSubmissionFormData>();

    return (
        <FormSection
            title="Opis oferty"
            description={
                'Podaj konkretne informacje, które pomogą moderatorowi ' +
                'ocenić ogłoszenie przed publikacją.'
            }
        >
            <div className="grid gap-4 md:grid-cols-2">
                <InputFormField
                    control={control}
                    name="title"
                    label="Tytuł"
                    placeholder="Np. Kierowca kat. B do dostaw miejskich"
                    className="md:col-span-2"
                    maxLength={180}
                />
                <TextareaFormField
                    control={control}
                    name="excerpt"
                    label="Krótki opis"
                    placeholder={
                        'Jedno lub dwa zdania, które pojawią się ' +
                        'na karcie oferty.'
                    }
                    className="md:col-span-2"
                    textareaClassName="min-h-24"
                    maxLength={280}
                />
                <TextareaFormField
                    control={control}
                    name="content"
                    label="Pełny opis oferty"
                    description={
                        'Dodaj kontekst o firmie, typie tras i najważniejszych ' +
                        'warunkach, których nie mieszczą pola poniżej.'
                    }
                    placeholder={
                        'Np. krótki opis firmy, floty, tras i sposobu ' +
                        'wdrożenia nowego kierowcy.'
                    }
                    className="md:col-span-2"
                    textareaClassName="min-h-36"
                />
            </div>
        </FormSection>
    );
};
