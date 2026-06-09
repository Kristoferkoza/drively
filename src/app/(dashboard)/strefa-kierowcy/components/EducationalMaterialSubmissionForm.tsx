'use client';

import { useEffect } from 'react';
import Link from 'next/link';

import { FormSection } from '@/components/form-controls';
import {
    CheckboxFormField,
    InputFormField,
    MultiSelectFormField,
    SingleSelectFormField,
    TextareaFormField,
} from '@/components/form-fields';
import type { SelectOption } from '@/components/select';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Form } from '@/components/ui/form';
import { Spinner } from '@/components/ui/spinner';

import { useFormStateToast } from '@/hooks/useFormStateToast';
import { useHookFormActionState } from '@/hooks/useHookFormActionState';
import { driverZoneRoutes } from '@/lib/routes';

import { submitEducationalMaterial } from '../lib/actions';
import {
    educationalMaterialSubmissionFormSchema,
    type EducationalMaterialSubmissionFormData,
} from '../lib/schemas';
import {
    DRIVER_ZONE_COMMERCIAL_LABEL_OPTIONS,
    DRIVER_ZONE_COURSE_STAGE_OPTIONS,
    DRIVER_ZONE_LEARNING_CATEGORY_OPTIONS,
    DRIVER_ZONE_MATERIAL_DIFFICULTY_LEVEL_OPTIONS,
    DRIVER_ZONE_MATERIAL_PRICE_TYPE_OPTIONS,
    DRIVER_ZONE_MATERIAL_TYPE_OPTIONS,
} from '../lib/utils';
import { DriverZonePublicationRules } from './DriverZonePublicationRules';

interface EducationalMaterialSubmissionFormProps {
    licenseCategoryOptions: SelectOption[];
    tagOptions: SelectOption[];
}

const DEFAULT_FORM_VALUES: EducationalMaterialSubmissionFormData = {
    title: '',
    excerpt: '',
    content: '',
    authorName: '',
    organizationName: '',
    externalUrl: '',
    city: '',
    licenseCategory: '',
    materialType: '',
    learningCategory: '',
    courseStage: '',
    priceType: 'FREE',
    materialDifficultyLevel: '',
    estimatedLearningMinutes: 20,
    learningGoal: '',
    practiceTasks: '',
    recommendedAfterProblem: '',
    priceAmount: null,
    priceCurrency: 'PLN',
    purchaseUrl: '',
    isDrivelyIntermediated: false,
    commercialLabel: '',
    authorRole: '',
    authorCity: '',
    authorSchoolName: '',
    authorUrl: '',
    authorBio: '',
    tags: [],
};

export const EducationalMaterialSubmissionForm = ({
    licenseCategoryOptions,
    tagOptions,
}: EducationalMaterialSubmissionFormProps) => {
    const { form, formRef, handleSubmit, state, pending } =
        useHookFormActionState({
            action: submitEducationalMaterial,
            schema: educationalMaterialSubmissionFormSchema,
            defaultFormValues: DEFAULT_FORM_VALUES,
        });

    useFormStateToast(state);

    useEffect(() => {
        if (!state.success) return;
        form.reset(DEFAULT_FORM_VALUES);
    }, [form, state.success]);

    return (
        <Card>
            <CardContent className="pt-6">
                <Form {...form}>
                    <form
                        ref={formRef}
                        onSubmit={handleSubmit}
                        className="space-y-8"
                        noValidate
                    >
                        <DriverZonePublicationRules variant="material" />

                        <FormSection
                            title="Opis materiału"
                            description="Podaj treść, która pomoże moderatorowi ocenić jakość i temat zgłoszenia."
                        >
                            <div className="grid gap-4 md:grid-cols-2">
                                <InputFormField
                                    control={form.control}
                                    name="title"
                                    label="Tytuł"
                                    placeholder="Np. Najczęstsze błędy przy parkowaniu"
                                    className="md:col-span-2"
                                    maxLength={180}
                                />
                                <TextareaFormField
                                    control={form.control}
                                    name="excerpt"
                                    label="Krótki opis"
                                    placeholder="Jedno lub dwa zdania, które pojawią się na karcie materiału."
                                    className="md:col-span-2"
                                    textareaClassName="min-h-24"
                                    maxLength={280}
                                />
                                <TextareaFormField
                                    control={form.control}
                                    name="content"
                                    label="Pełniejszy opis materiału"
                                    description="Opisz, czego dotyczy materiał, dla kogo jest przydatny i co użytkownik zyska po jego przerobieniu."
                                    placeholder="Opisz zakres materiału, format i najważniejsze korzyści dla kursanta."
                                    className="md:col-span-2"
                                    textareaClassName="min-h-40"
                                />
                            </div>
                        </FormSection>

                        <FormSection
                            title="Klasyfikacja"
                            description="Ułatwia to filtrowanie materiałów po formacie, temacie i etapie kursu."
                        >
                            <div className="grid gap-4 md:grid-cols-2">
                                <SingleSelectFormField
                                    control={form.control}
                                    name="materialType"
                                    label="Typ materiału"
                                    placeholder="Wybierz typ materiału"
                                    options={DRIVER_ZONE_MATERIAL_TYPE_OPTIONS}
                                />
                                <SingleSelectFormField
                                    control={form.control}
                                    name="learningCategory"
                                    label="Temat nauki"
                                    placeholder="Wybierz temat"
                                    options={
                                        DRIVER_ZONE_LEARNING_CATEGORY_OPTIONS
                                    }
                                />
                                <SingleSelectFormField
                                    control={form.control}
                                    name="courseStage"
                                    label="Etap kursu"
                                    placeholder="Wybierz etap"
                                    options={DRIVER_ZONE_COURSE_STAGE_OPTIONS}
                                />
                                <SingleSelectFormField
                                    control={form.control}
                                    name="materialDifficultyLevel"
                                    label="Poziom materiału"
                                    placeholder="Wybierz poziom"
                                    options={
                                        DRIVER_ZONE_MATERIAL_DIFFICULTY_LEVEL_OPTIONS
                                    }
                                />
                                <InputFormField
                                    control={form.control}
                                    name="estimatedLearningMinutes"
                                    label="Czas przerobienia w minutach"
                                    placeholder="Np. 20"
                                    type="number"
                                    min={5}
                                    max={600}
                                    step="1"
                                />
                                <SingleSelectFormField
                                    control={form.control}
                                    name="licenseCategory"
                                    label="Kategoria prawa jazdy"
                                    placeholder="Wybierz kategorię"
                                    options={licenseCategoryOptions}
                                />
                                <InputFormField
                                    control={form.control}
                                    name="city"
                                    label="Miasto"
                                    placeholder="Np. Warszawa"
                                    maxLength={120}
                                />
                                <TextareaFormField
                                    control={form.control}
                                    name="learningGoal"
                                    label="Cel materiału"
                                    description="Napisz, co użytkownik ma umieć albo rozumieć po przerobieniu materiału."
                                    placeholder="Np. Kursant potrafi samodzielnie rozplanować parkowanie równoległe."
                                    className="md:col-span-2"
                                    textareaClassName="min-h-24"
                                    maxLength={300}
                                />
                                <TextareaFormField
                                    control={form.control}
                                    name="practiceTasks"
                                    label="Zadania po materiale"
                                    placeholder="Np. Wykonaj trzy powtórzenia manewru i zapisz, gdzie pojawia się błąd."
                                    className="md:col-span-2"
                                    textareaClassName="min-h-24"
                                />
                                <TextareaFormField
                                    control={form.control}
                                    name="recommendedAfterProblem"
                                    label="Polecaj po problemie"
                                    placeholder="Np. Nieudane parkowanie równoległe albo stres przed egzaminem."
                                    className="md:col-span-2"
                                    textareaClassName="min-h-24"
                                    maxLength={250}
                                />
                                <MultiSelectFormField
                                    control={form.control}
                                    name="tags"
                                    label="Tagi"
                                    placeholder="Wybierz tagi"
                                    options={tagOptions}
                                    maxItemsDisplayed={2}
                                />
                            </div>
                        </FormSection>

                        <FormSection
                            title="Dostępność i oznaczenia"
                            description="Oddziel darmowe materiały od płatnych ofert i oznacz treści partnerskie."
                        >
                            <div className="grid gap-4 md:grid-cols-2">
                                <SingleSelectFormField
                                    control={form.control}
                                    name="priceType"
                                    label="Dostępność cenowa"
                                    placeholder="Wybierz dostępność"
                                    options={
                                        DRIVER_ZONE_MATERIAL_PRICE_TYPE_OPTIONS
                                    }
                                />
                                <SingleSelectFormField
                                    control={form.control}
                                    name="commercialLabel"
                                    label="Oznaczenie komercyjne"
                                    placeholder="Brak oznaczenia"
                                    options={
                                        DRIVER_ZONE_COMMERCIAL_LABEL_OPTIONS
                                    }
                                />
                                <InputFormField
                                    control={form.control}
                                    name="priceAmount"
                                    label="Cena"
                                    placeholder="Np. 29.00"
                                    type="number"
                                    min={0}
                                    step="0.01"
                                />
                                <InputFormField
                                    control={form.control}
                                    name="priceCurrency"
                                    label="Waluta"
                                    placeholder="PLN"
                                    maxLength={3}
                                />
                                <InputFormField
                                    control={form.control}
                                    name="purchaseUrl"
                                    label="Link do zakupu lub oferty"
                                    placeholder="https://..."
                                    className="md:col-span-2"
                                    inputMode="url"
                                />
                                <CheckboxFormField
                                    control={form.control}
                                    name="isDrivelyIntermediated"
                                    label="Zakup lub kontakt obsługiwany przez Drively"
                                    className="md:col-span-2"
                                />
                            </div>
                        </FormSection>

                        <FormSection
                            title="Autor i link"
                            description="Dane autora budują wiarygodność materiału i zostaną pokazane po akceptacji."
                        >
                            <div className="grid gap-4 md:grid-cols-2">
                                <InputFormField
                                    control={form.control}
                                    name="authorName"
                                    label="Autor"
                                    placeholder="Np. Jan Kowalski"
                                    maxLength={150}
                                />
                                <InputFormField
                                    control={form.control}
                                    name="organizationName"
                                    label="Organizacja lub marka"
                                    placeholder="Np. Instruktor niezależny"
                                    maxLength={150}
                                />
                                <InputFormField
                                    control={form.control}
                                    name="authorRole"
                                    label="Rola autora"
                                    placeholder="Np. instruktor nauki jazdy"
                                    maxLength={120}
                                />
                                <InputFormField
                                    control={form.control}
                                    name="authorCity"
                                    label="Miasto autora"
                                    placeholder="Np. Warszawa"
                                    maxLength={120}
                                />
                                <InputFormField
                                    control={form.control}
                                    name="authorSchoolName"
                                    label="Szkoła lub firma autora"
                                    placeholder="Np. OSK Demo"
                                    maxLength={150}
                                />
                                <InputFormField
                                    control={form.control}
                                    name="authorUrl"
                                    label="Link do profilu autora"
                                    placeholder="https://..."
                                    inputMode="url"
                                />
                                <TextareaFormField
                                    control={form.control}
                                    name="authorBio"
                                    label="Krótki opis autora"
                                    placeholder="Napisz krótko, dlaczego autor jest wiarygodny w tym temacie."
                                    className="md:col-span-2"
                                    textareaClassName="min-h-24"
                                    maxLength={500}
                                />
                                <InputFormField
                                    control={form.control}
                                    name="externalUrl"
                                    label="Link do materiału"
                                    placeholder="https://..."
                                    className="md:col-span-2"
                                    inputMode="url"
                                />
                            </div>
                        </FormSection>

                        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                            <Button asChild variant="ghost">
                                <Link
                                    href={driverZoneRoutes.educationalMaterials.format()}
                                >
                                    Anuluj
                                </Link>
                            </Button>
                            <Button type="submit" disabled={pending}>
                                Wyślij do weryfikacji
                                {pending && <Spinner />}
                            </Button>
                        </div>
                    </form>
                </Form>
            </CardContent>
        </Card>
    );
};
