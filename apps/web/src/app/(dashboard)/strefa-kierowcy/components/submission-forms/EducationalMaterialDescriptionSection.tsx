'use client';

import { useFormContext } from 'react-hook-form';

import { FormSection } from '@/components/form-controls';
import { InputFormField, TextareaFormField } from '@/components/form-fields';

import type { EducationalMaterialSubmissionFormData } from '../../lib/schemas';

export const EducationalMaterialDescriptionSection = () => {
    const { control } = useFormContext<EducationalMaterialSubmissionFormData>();

    return (
        <FormSection
            title="Opis materiału"
            description="Podaj treść, która pomoże moderatorowi ocenić jakość i temat zgłoszenia."
        >
            <div className="grid gap-4 md:grid-cols-2">
                <InputFormField
                    control={control}
                    name="title"
                    label="Tytuł"
                    placeholder="Np. Najczęstsze błędy przy parkowaniu"
                    className="md:col-span-2"
                    maxLength={180}
                />
                <TextareaFormField
                    control={control}
                    name="excerpt"
                    label="Krótki opis"
                    placeholder="Jedno lub dwa zdania, które pojawią się na karcie materiału."
                    className="md:col-span-2"
                    textareaClassName="min-h-24"
                    maxLength={280}
                />
                <TextareaFormField
                    control={control}
                    name="content"
                    label="Pełniejszy opis materiału"
                    description="Opisz, czego dotyczy materiał, dla kogo jest przydatny i co użytkownik zyska po jego przerobieniu."
                    placeholder="Opisz zakres materiału, format i najważniejsze korzyści dla kursanta."
                    className="md:col-span-2"
                    textareaClassName="min-h-40"
                />
            </div>
        </FormSection>
    );
};
