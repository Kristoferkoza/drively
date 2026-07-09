'use client';

import { useFormContext } from 'react-hook-form';

import { FormSection } from '@/components/form-controls';
import {
    InputFormField,
    MultiSelectFormField,
    TextareaFormField,
} from '@/components/form-fields';
import type { SelectOption } from '@/components/select';

import type { JobOfferSubmissionFormData } from '../../lib/schemas';

interface JobOfferContactSectionProps {
    tagOptions: SelectOption[];
}

export const JobOfferContactSection = ({
    tagOptions,
}: JobOfferContactSectionProps) => {
    const { control } = useFormContext<JobOfferSubmissionFormData>();

    return (
        <FormSection
            title="Firma i kontakt"
            description={
                'Podaj dane firmy oraz przynajmniej jedną metodę kontaktu: ' +
                'link, e-mail albo telefon.'
            }
        >
            <div className="grid gap-4 md:grid-cols-2">
                <InputFormField
                    control={control}
                    name="organizationName"
                    label="Nazwa firmy"
                    placeholder="Np. Demo Logistics"
                    maxLength={150}
                />
                <InputFormField
                    control={control}
                    name="employerWebsiteUrl"
                    label="Strona firmy"
                    placeholder="https://..."
                    inputMode="url"
                />
                <TextareaFormField
                    control={control}
                    name="employerDescription"
                    label="Krótki opis pracodawcy"
                    description="Pomaga odróżnić wiarygodne ogłoszenie od anonimowej treści."
                    placeholder="Np. lokalna firma kurierska z flotą aut miejskich."
                    className="md:col-span-2"
                    textareaClassName="min-h-24"
                    maxLength={500}
                />
                <InputFormField
                    control={control}
                    name="externalUrl"
                    label="Link do aplikowania"
                    placeholder="https://..."
                    inputMode="url"
                />
                <InputFormField
                    control={control}
                    name="contactEmail"
                    label="E-mail rekrutacyjny"
                    placeholder="rekrutacja@example.com"
                    type="email"
                    inputMode="email"
                />
                <InputFormField
                    control={control}
                    name="contactPhone"
                    label="Telefon rekrutacyjny"
                    placeholder="+48 500 000 000"
                    type="tel"
                    inputMode="tel"
                    maxLength={40}
                />
                <MultiSelectFormField
                    control={control}
                    name="tags"
                    label="Tagi"
                    placeholder="Wybierz tagi"
                    options={tagOptions}
                    className="md:col-span-2"
                    maxItemsDisplayed={2}
                />
            </div>
        </FormSection>
    );
};
