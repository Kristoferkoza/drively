'use client';

import { useEffect } from 'react';

import Link from 'next/link';

import { FormSection } from '@/components/form-controls';
import {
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
                            description="Ułatwia to późniejsze filtrowanie materiałów w Strefie kierowcy."
                        >
                            <div className="grid gap-4 md:grid-cols-2">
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
                                <MultiSelectFormField
                                    control={form.control}
                                    name="tags"
                                    label="Tagi"
                                    placeholder="Wybierz tagi"
                                    options={tagOptions}
                                    className="md:col-span-2"
                                    maxItemsDisplayed={2}
                                />
                            </div>
                        </FormSection>

                        <FormSection
                            title="Autor i link"
                            description="Te dane pomagają zweryfikować materiał. Zostaną opublikowane dopiero po akceptacji."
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
