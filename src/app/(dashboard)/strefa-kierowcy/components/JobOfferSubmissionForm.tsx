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

import { DriverZonePublicationRules } from './DriverZonePublicationRules';

import { submitJobOffer } from '../lib/actions';
import {
    jobOfferSubmissionFormSchema,
    type JobOfferSubmissionFormData,
} from '../lib/schemas';

interface JobOfferSubmissionFormProps {
    licenseCategoryOptions: SelectOption[];
    tagOptions: SelectOption[];
}

const JOB_OFFER_TYPE_OPTIONS: SelectOption[] = [
    { value: 'DRIVER_CATEGORY_B', label: 'Kierowca kat. B' },
    { value: 'DELIVERY_DRIVER', label: 'Dostawca' },
    { value: 'COURIER', label: 'Kurier' },
    { value: 'VAN_DRIVER', label: 'Kierowca busa' },
    { value: 'DRIVER_CATEGORY_C', label: 'Kierowca kat. C' },
    { value: 'DRIVER_CATEGORY_CE', label: 'Kierowca C+E' },
    { value: 'BUS_DRIVER', label: 'Kierowca autobusu' },
    { value: 'INTERNATIONAL_TRANSPORT', label: 'Transport międzynarodowy' },
    { value: 'LOCAL_TRANSPORT', label: 'Transport lokalny' },
    { value: 'SEASONAL_WORK', label: 'Praca sezonowa' },
    { value: 'INTERNSHIP', label: 'Staż/praktyka' },
];

const JOB_WORK_MODE_OPTIONS: SelectOption[] = [
    { value: 'LOCAL', label: 'Lokalna' },
    { value: 'NATIONAL', label: 'Krajowa' },
    { value: 'INTERNATIONAL', label: 'Międzynarodowa' },
    { value: 'MIXED', label: 'Mieszana' },
];

const JOB_CONTRACT_TYPE_OPTIONS: SelectOption[] = [
    { value: 'EMPLOYMENT_CONTRACT', label: 'Umowa o pracę' },
    { value: 'B2B', label: 'B2B' },
    { value: 'MANDATE_CONTRACT', label: 'Umowa zlecenie' },
    { value: 'TEMPORARY_CONTRACT', label: 'Umowa tymczasowa' },
];

const JOB_EXPERIENCE_LEVEL_OPTIONS: SelectOption[] = [
    { value: 'NO_EXPERIENCE', label: 'Bez doświadczenia' },
    { value: 'EXPERIENCE_WELCOME', label: 'Doświadczenie mile widziane' },
    { value: 'EXPERIENCE_REQUIRED', label: 'Wymagane doświadczenie' },
    {
        value: 'PROFESSIONAL_EXPERIENCE',
        label: 'Doświadczenie w transporcie zawodowym',
    },
];

const DEFAULT_FORM_VALUES: JobOfferSubmissionFormData = {
    title: '',
    excerpt: '',
    content: '',
    organizationName: '',
    employerDescription: '',
    employerWebsiteUrl: '',
    externalUrl: '',
    contactEmail: '',
    contactPhone: '',
    city: '',
    licenseCategory: '',
    jobOfferType: '',
    jobContractType: '',
    jobRequirements: '',
    jobResponsibilities: '',
    jobWorkMode: '',
    jobWorkSystem: '',
    jobSalary: '',
    jobSalaryMin: null,
    jobSalaryMax: null,
    jobBenefits: '',
    jobApplicationDeadline: '',
    isRemoteRecruitment: false,
    jobExperienceLevel: '',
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
                        <DriverZonePublicationRules variant="jobOffer" />

                        <FormSection
                            title="Opis oferty"
                            description={
                                'Podaj konkretne informacje, które pomogą moderatorowi ' +
                                'ocenić ogłoszenie przed publikacją.'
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
                                        'Jedno lub dwa zdania, które pojawią się ' +
                                        'na karcie oferty.'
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

                        <FormSection
                            title="Warunki pracy"
                            description={
                                'Te pola będą widoczne przy ofercie i pomagają szybko ' +
                                'ocenić dopasowanie ogłoszenia.'
                            }
                        >
                            <div className="grid gap-4 md:grid-cols-2">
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
                                <SingleSelectFormField
                                    control={form.control}
                                    name="jobOfferType"
                                    label="Typ pracy"
                                    placeholder="Wybierz typ pracy"
                                    options={JOB_OFFER_TYPE_OPTIONS}
                                />
                                <SingleSelectFormField
                                    control={form.control}
                                    name="jobContractType"
                                    label="Typ umowy"
                                    placeholder="Wybierz typ umowy"
                                    options={JOB_CONTRACT_TYPE_OPTIONS}
                                />
                                <SingleSelectFormField
                                    control={form.control}
                                    name="jobWorkMode"
                                    label="Tryb pracy"
                                    placeholder="Wybierz tryb"
                                    options={JOB_WORK_MODE_OPTIONS}
                                />
                                <InputFormField
                                    control={form.control}
                                    name="jobWorkSystem"
                                    label="System pracy"
                                    placeholder="Np. codziennie w domu, 2/1, weekendy"
                                    maxLength={120}
                                />
                                <InputFormField
                                    control={form.control}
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
                                    control={form.control}
                                    name="jobSalaryMin"
                                    label="Wynagrodzenie od"
                                    description="Opcjonalna kwota do filtrowania ofert."
                                    placeholder="Np. 6000"
                                    type="number"
                                    min="0"
                                    inputMode="numeric"
                                />
                                <InputFormField
                                    control={form.control}
                                    name="jobSalaryMax"
                                    label="Wynagrodzenie do"
                                    description="Zostaw puste, jeśli firma nie podaje widełek."
                                    placeholder="Np. 8000"
                                    type="number"
                                    min="0"
                                    inputMode="numeric"
                                />
                                <InputFormField
                                    control={form.control}
                                    name="jobApplicationDeadline"
                                    label="Termin aplikowania"
                                    description="Opcjonalna data widoczna przy ofercie."
                                    type="date"
                                />
                                <CheckboxFormField
                                    control={form.control}
                                    name="isRemoteRecruitment"
                                    label="Rekrutacja może odbyć się zdalnie"
                                    className="items-start pt-6"
                                />
                            </div>
                        </FormSection>

                        <FormSection
                            title="Wymagania i obowiązki"
                            description={
                                'Rozdzielenie wymagań i obowiązków ułatwia porównywanie ' +
                                'ofert oraz późniejszą moderację.'
                            }
                        >
                            <div className="grid gap-4 md:grid-cols-2">
                                <SingleSelectFormField
                                    control={form.control}
                                    name="jobExperienceLevel"
                                    label="Wymagane doświadczenie"
                                    placeholder="Wybierz poziom doświadczenia"
                                    options={JOB_EXPERIENCE_LEVEL_OPTIONS}
                                    className="md:col-span-2"
                                />
                                <TextareaFormField
                                    control={form.control}
                                    name="jobRequirements"
                                    label="Wymagania"
                                    placeholder={
                                        'Np. prawo jazdy, doświadczenie, badania, kod 95, ' +
                                        'karta kierowcy, języki.'
                                    }
                                    textareaClassName="min-h-36"
                                />
                                <TextareaFormField
                                    control={form.control}
                                    name="jobResponsibilities"
                                    label="Obowiązki"
                                    placeholder={
                                        'Np. dostawy miejskie, przewóz osób, kontakt z klientem, ' +
                                        'rozliczanie tras.'
                                    }
                                    textareaClassName="min-h-36"
                                />
                                <TextareaFormField
                                    control={form.control}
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

                        <FormSection
                            title="Firma i kontakt"
                            description={
                                'Podaj dane firmy oraz przynajmniej jedną metodę kontaktu: ' +
                                'link, e-mail albo telefon.'
                            }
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
                                    name="employerWebsiteUrl"
                                    label="Strona firmy"
                                    placeholder="https://..."
                                    inputMode="url"
                                />
                                <TextareaFormField
                                    control={form.control}
                                    name="employerDescription"
                                    label="Krótki opis pracodawcy"
                                    description="Pomaga odróżnić wiarygodne ogłoszenie od anonimowej treści."
                                    placeholder="Np. lokalna firma kurierska z flotą aut miejskich."
                                    className="md:col-span-2"
                                    textareaClassName="min-h-24"
                                    maxLength={500}
                                />
                                <InputFormField
                                    control={form.control}
                                    name="externalUrl"
                                    label="Link do aplikowania"
                                    placeholder="https://..."
                                    inputMode="url"
                                />
                                <InputFormField
                                    control={form.control}
                                    name="contactEmail"
                                    label="E-mail rekrutacyjny"
                                    placeholder="rekrutacja@example.com"
                                    type="email"
                                    inputMode="email"
                                />
                                <InputFormField
                                    control={form.control}
                                    name="contactPhone"
                                    label="Telefon rekrutacyjny"
                                    placeholder="+48 500 000 000"
                                    type="tel"
                                    inputMode="tel"
                                    maxLength={40}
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
                                <Link
                                    href={driverZoneRoutes.jobOffers.format()}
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
