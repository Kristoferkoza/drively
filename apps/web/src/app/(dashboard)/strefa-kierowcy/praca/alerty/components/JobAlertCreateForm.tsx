'use client';

import { useEffect } from 'react';

import {
    InputFormField,
    SingleSelectFormField,
} from '@/components/form-fields';
import type { SelectOption } from '@/components/select';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Form } from '@/components/ui/form';
import { Spinner } from '@/components/ui/spinner';

import { useFormStateToast } from '@/hooks/useFormStateToast';
import { useHookFormActionState } from '@/hooks/useHookFormActionState';
import { applyFieldErrors } from '@/lib/forms/applyFieldErrors';

import { createJobAlert } from '../../../lib/actions';
import {
    jobAlertFormSchema,
    type JobAlertFormData,
} from '../../../lib/schemas';

const JOB_ALERT_FORM_DEFAULT_VALUES: JobAlertFormData = {
    name: '',
    city: '',
    licenseCategory: '',
    jobOfferType: '',
    jobContractType: '',
    jobWorkMode: '',
    jobExperienceLevel: '',
};

interface JobAlertCreateFormProps {
    licenseCategoryOptions: SelectOption[];
    jobOfferTypeOptions: SelectOption[];
    jobContractTypeOptions: SelectOption[];
    jobWorkModeOptions: SelectOption[];
    jobExperienceLevelOptions: SelectOption[];
}

export const JobAlertCreateForm = ({
    licenseCategoryOptions,
    jobOfferTypeOptions,
    jobContractTypeOptions,
    jobWorkModeOptions,
    jobExperienceLevelOptions,
}: JobAlertCreateFormProps) => {
    const { form, formRef, handleSubmit, state, pending } =
        useHookFormActionState({
            action: createJobAlert,
            schema: jobAlertFormSchema,
            defaultFormValues: JOB_ALERT_FORM_DEFAULT_VALUES,
        });

    useFormStateToast(state);

    useEffect(() => {
        if (!state.success) return;
        form.reset(JOB_ALERT_FORM_DEFAULT_VALUES);
    }, [form, state]);

    useEffect(() => {
        applyFieldErrors(form, state.fieldErrors, {
            name: 'name',
            city: 'city',
            licenseCategory: 'licenseCategory',
            jobOfferType: 'jobOfferType',
            jobContractType: 'jobContractType',
            jobWorkMode: 'jobWorkMode',
            jobExperienceLevel: 'jobExperienceLevel',
        });
    }, [form, state]);

    return (
        <Card>
            <CardHeader>
                <CardTitle>Nowy alert</CardTitle>
            </CardHeader>
            <CardContent>
                <Form {...form}>
                    <form
                        ref={formRef}
                        onSubmit={handleSubmit}
                        className="space-y-6"
                        noValidate
                    >
                        <div className="grid gap-4 lg:grid-cols-2">
                            <InputFormField
                                control={form.control}
                                name="name"
                                label="Nazwa alertu"
                                placeholder="np. Kat. B w Warszawie"
                            />
                            <InputFormField
                                control={form.control}
                                name="city"
                                label="Miasto"
                                placeholder="np. Warszawa"
                            />
                            <SingleSelectFormField
                                control={form.control}
                                name="licenseCategory"
                                label="Kategoria prawa jazdy"
                                options={licenseCategoryOptions}
                                placeholder="Dowolnie"
                                clearOptionText="Dowolnie"
                            />
                            <SingleSelectFormField
                                control={form.control}
                                name="jobOfferType"
                                label="Typ pracy"
                                options={jobOfferTypeOptions}
                                placeholder="Dowolnie"
                                clearOptionText="Dowolnie"
                            />
                            <SingleSelectFormField
                                control={form.control}
                                name="jobContractType"
                                label="Typ umowy"
                                options={jobContractTypeOptions}
                                placeholder="Dowolnie"
                                clearOptionText="Dowolnie"
                            />
                            <SingleSelectFormField
                                control={form.control}
                                name="jobWorkMode"
                                label="Tryb pracy"
                                options={jobWorkModeOptions}
                                placeholder="Dowolnie"
                                clearOptionText="Dowolnie"
                            />
                            <SingleSelectFormField
                                control={form.control}
                                name="jobExperienceLevel"
                                label="Doświadczenie"
                                options={jobExperienceLevelOptions}
                                placeholder="Dowolnie"
                                clearOptionText="Dowolnie"
                            />
                        </div>
                        <div className="flex justify-end">
                            <Button type="submit" disabled={pending}>
                                {pending && <Spinner />}
                                Utwórz alert
                            </Button>
                        </div>
                    </form>
                </Form>
            </CardContent>
        </Card>
    );
};
