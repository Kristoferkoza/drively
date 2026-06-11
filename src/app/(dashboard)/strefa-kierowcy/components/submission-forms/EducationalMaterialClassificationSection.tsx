'use client';

import { useFormContext } from 'react-hook-form';

import { FormSection } from '@/components/form-controls';
import {
    InputFormField,
    MultiSelectFormField,
    SingleSelectFormField,
    TextareaFormField,
} from '@/components/form-fields';
import type { SelectOption } from '@/components/select';

import type { EducationalMaterialSubmissionFormData } from '../../lib/schemas';
import {
    DRIVER_ZONE_COURSE_STAGE_OPTIONS,
    DRIVER_ZONE_LEARNING_CATEGORY_OPTIONS,
    DRIVER_ZONE_MATERIAL_DIFFICULTY_LEVEL_OPTIONS,
    DRIVER_ZONE_MATERIAL_TYPE_OPTIONS,
} from '../../lib/utils';

interface EducationalMaterialClassificationSectionProps {
    licenseCategoryOptions: SelectOption[];
    tagOptions: SelectOption[];
}

export const EducationalMaterialClassificationSection = ({
    licenseCategoryOptions,
    tagOptions,
}: EducationalMaterialClassificationSectionProps) => {
    const { control } = useFormContext<EducationalMaterialSubmissionFormData>();

    return (
        <FormSection
            title="Klasyfikacja"
            description="Ułatwia to filtrowanie materiałów po formacie, temacie i etapie kursu."
        >
            <div className="grid gap-4 md:grid-cols-2">
                <SingleSelectFormField
                    control={control}
                    name="materialType"
                    label="Typ materiału"
                    placeholder="Wybierz typ materiału"
                    options={DRIVER_ZONE_MATERIAL_TYPE_OPTIONS}
                />
                <SingleSelectFormField
                    control={control}
                    name="learningCategory"
                    label="Temat nauki"
                    placeholder="Wybierz temat"
                    options={DRIVER_ZONE_LEARNING_CATEGORY_OPTIONS}
                />
                <SingleSelectFormField
                    control={control}
                    name="courseStage"
                    label="Etap kursu"
                    placeholder="Wybierz etap"
                    options={DRIVER_ZONE_COURSE_STAGE_OPTIONS}
                />
                <SingleSelectFormField
                    control={control}
                    name="materialDifficultyLevel"
                    label="Poziom materiału"
                    placeholder="Wybierz poziom"
                    options={DRIVER_ZONE_MATERIAL_DIFFICULTY_LEVEL_OPTIONS}
                />
                <InputFormField
                    control={control}
                    name="estimatedLearningMinutes"
                    label="Czas przerobienia w minutach"
                    placeholder="Np. 20"
                    type="number"
                    min={5}
                    max={600}
                    step="1"
                />
                <SingleSelectFormField
                    control={control}
                    name="licenseCategory"
                    label="Kategoria prawa jazdy"
                    placeholder="Wybierz kategorię"
                    options={licenseCategoryOptions}
                />
                <InputFormField
                    control={control}
                    name="city"
                    label="Miasto"
                    placeholder="Np. Warszawa"
                    maxLength={120}
                />
                <TextareaFormField
                    control={control}
                    name="learningGoal"
                    label="Cel materiału"
                    description="Napisz, co użytkownik ma umieć albo rozumieć po przerobieniu materiału."
                    placeholder="Np. Kursant potrafi samodzielnie rozplanować parkowanie równoległe."
                    className="md:col-span-2"
                    textareaClassName="min-h-24"
                    maxLength={300}
                />
                <TextareaFormField
                    control={control}
                    name="practiceTasks"
                    label="Zadania po materiale"
                    placeholder="Np. Wykonaj trzy powtórzenia manewru i zapisz, gdzie pojawia się błąd."
                    className="md:col-span-2"
                    textareaClassName="min-h-24"
                />
                <TextareaFormField
                    control={control}
                    name="recommendedAfterProblem"
                    label="Polecaj po problemie"
                    placeholder="Np. Nieudane parkowanie równoległe albo stres przed egzaminem."
                    className="md:col-span-2"
                    textareaClassName="min-h-24"
                    maxLength={250}
                />
                <MultiSelectFormField
                    control={control}
                    name="tags"
                    label="Tagi"
                    placeholder="Wybierz tagi"
                    options={tagOptions}
                    maxItemsDisplayed={2}
                />
            </div>
        </FormSection>
    );
};
