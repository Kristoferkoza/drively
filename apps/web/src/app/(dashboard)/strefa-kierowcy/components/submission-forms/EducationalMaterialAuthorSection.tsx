'use client';

import { useFormContext } from 'react-hook-form';

import { FormSection } from '@/components/form-controls';
import { InputFormField, TextareaFormField } from '@/components/form-fields';

import type { EducationalMaterialSubmissionFormData } from '../../lib/schemas';

export const EducationalMaterialAuthorSection = () => {
    const { control } = useFormContext<EducationalMaterialSubmissionFormData>();

    return (
        <FormSection
            title="Autor i link"
            description="Dane autora budują wiarygodność materiału i zostaną pokazane po akceptacji."
        >
            <div className="grid gap-4 md:grid-cols-2">
                <InputFormField
                    control={control}
                    name="authorName"
                    label="Autor"
                    placeholder="Np. Jan Kowalski"
                    maxLength={150}
                />
                <InputFormField
                    control={control}
                    name="organizationName"
                    label="Organizacja lub marka"
                    placeholder="Np. Instruktor niezależny"
                    maxLength={150}
                />
                <InputFormField
                    control={control}
                    name="authorRole"
                    label="Rola autora"
                    placeholder="Np. instruktor nauki jazdy"
                    maxLength={120}
                />
                <InputFormField
                    control={control}
                    name="authorCity"
                    label="Miasto autora"
                    placeholder="Np. Warszawa"
                    maxLength={120}
                />
                <InputFormField
                    control={control}
                    name="authorSchoolName"
                    label="Szkoła lub firma autora"
                    placeholder="Np. OSK Demo"
                    maxLength={150}
                />
                <InputFormField
                    control={control}
                    name="authorUrl"
                    label="Link do profilu autora"
                    placeholder="https://..."
                    inputMode="url"
                />
                <TextareaFormField
                    control={control}
                    name="authorBio"
                    label="Krótki opis autora"
                    placeholder="Napisz krótko, dlaczego autor jest wiarygodny w tym temacie."
                    className="md:col-span-2"
                    textareaClassName="min-h-24"
                    maxLength={500}
                />
                <InputFormField
                    control={control}
                    name="externalUrl"
                    label="Link do materiału"
                    placeholder="https://..."
                    className="md:col-span-2"
                    inputMode="url"
                />
            </div>
        </FormSection>
    );
};
