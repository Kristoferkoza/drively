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

import { submitJobOffer } from '../lib/actions';
import {
    jobOfferSubmissionFormSchema,
    type JobOfferSubmissionFormData,
} from '../lib/schemas';

interface JobOfferSubmissionFormProps {
    licenseCategoryOptions: SelectOption[];
    tagOptions: SelectOption[];
}

const DEFAULT_FORM_VALUES: JobOfferSubmissionFormData = {
    title: '',
    excerpt: '',
    content: '',
    organizationName: '',
    externalUrl: '',
    city: '',
    licenseCategory: '',
    tags: [],
};

export const JobOfferSubmissionForm = ({
    licenseCategoryOptions,
    tagOptions,
}: JobOfferSubmissionFormProps) => {
    const { form, formRef, handleSubmit, state, pending } =
        useHookFormActionState({
            action: submitJobOffer,
            schema: jobOfferSubmissionFormSchema,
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
                            title="Opis oferty"
                            description={
                                'Podaj konkretne informacje, które pomogą moderatorowi '
                                + 'ocenić ogłoszenie przed publikacją.'
                            }
                        >
                            <div className="grid gap-4 md:grid-cols-2">
                                <InputFormField
                                    control={form.control}
                                    name="title"
                                    label="Tytuł"
                                    placeholder="Np. Kierowca kat. B do dostaw miejskich"
                                    className="md:col-span-2"
                                    maxLength={180}
                                />
                                <TextareaFormField
                                    control={form.control}
                                    name="excerpt"
                                    label="Krótki opis"
                                    placeholder={
                                        'Jedno lub dwa zdania, które pojawią się '
                                        + 'na karcie oferty.'
                                    }
                                    className="md:col-span-2"
                                    textareaClassName="min-h-24"
                                    maxLength={280}
                                />
                                <TextareaFormField
                                    control={form.control}
                                    name="content"
                                    label="Pełny opis oferty"
                                    description={
                                        'Opisz wymagania, obowiązki, tryb pracy '
                                        + 'i najważniejsze warunki.'
                                    }
                                    placeholder={
                                        'Np. wymagane uprawnienia, doświadczenie, '
                                        + 'system pracy i sposób aplikowania.'
                                    }
                                    className="md:col-span-2"
                                    textareaClassName="min-h-40"
                                />
                            </div>
                        </FormSection>

                        <FormSection
                            title="Firma i lokalizacja"
                            description="Te dane będą widoczne przy ofercie po jej zaakceptowaniu."
                        >
                            <div className="grid gap-4 md:grid-cols-2">
                                <InputFormField
                                    control={form.control}
                                    name="organizationName"
                                    label="Nazwa firmy"
                                    placeholder="Np. Demo Logistics"
                                    maxLength={150}
                                />
                                <InputFormField
                                    control={form.control}
                                    name="city"
                                    label="Lokalizacja"
                                    placeholder="Np. Warszawa"
                                    maxLength={120}
                                />
                                <SingleSelectFormField
                                    control={form.control}
                                    name="licenseCategory"
                                    label="Wymagana kategoria prawa jazdy"
                                    placeholder="Wybierz kategorię"
                                    options={licenseCategoryOptions}
                                />
                                <InputFormField
                                    control={form.control}
                                    name="externalUrl"
                                    label="Link do aplikowania"
                                    placeholder="https://..."
                                    inputMode="url"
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

                        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                            <Button asChild variant="ghost">
                                <Link href={driverZoneRoutes.jobOffers.format()}>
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
