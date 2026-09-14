'use client';

import { useEffect } from 'react';

import {
    CheckboxFormField,
    InputFormField,
    SingleSelectFormField,
} from '@/components/form-fields';
import type { SelectOption } from '@/components/select';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Form } from '@/components/ui/form';
import { Spinner } from '@/components/ui/spinner';

import { useFormStateToast } from '@/hooks/use-form-state-toast';
import { useHookFormActionState } from '@/hooks/use-hook-form-action-state';
import { applyFieldErrors } from '@/lib/forms/apply-field-errors';

import { createLegalUpdateSubscription } from '../../../lib/actions/legal-update-subscriptions';
import {
    legalUpdateSubscriptionFormSchema,
    type LegalUpdateSubscriptionFormData,
} from '../../../lib/schemas';

const SUBSCRIPTION_FORM_DEFAULT_VALUES: LegalUpdateSubscriptionFormData = {
    name: '',
    city: '',
    licenseCategory: '',
    legalScope: '',
    legalImpactLevel: '',
    importantOnly: false,
};

interface LegalUpdateSubscriptionCreateFormProps {
    licenseCategoryOptions: SelectOption[];
    legalScopeOptions: SelectOption[];
    legalImpactLevelOptions: SelectOption[];
}

export const LegalUpdateSubscriptionCreateForm = ({
    licenseCategoryOptions,
    legalScopeOptions,
    legalImpactLevelOptions,
}: LegalUpdateSubscriptionCreateFormProps) => {
    const { form, formRef, handleSubmit, state, pending } =
        useHookFormActionState({
            action: createLegalUpdateSubscription,
            schema: legalUpdateSubscriptionFormSchema,
            defaultFormValues: SUBSCRIPTION_FORM_DEFAULT_VALUES,
        });

    useFormStateToast(state);

    useEffect(() => {
        if (!state.success) return;
        form.reset(SUBSCRIPTION_FORM_DEFAULT_VALUES);
    }, [form, state]);

    useEffect(() => {
        applyFieldErrors(form, state.fieldErrors, {
            name: 'name',
            city: 'city',
            licenseCategory: 'licenseCategory',
            legalScope: 'legalScope',
            legalImpactLevel: 'legalImpactLevel',
            importantOnly: 'importantOnly',
        });
    }, [form, state]);

    return (
        <Card>
            <CardHeader>
                <CardTitle>Nowe powiadomienie</CardTitle>
            </CardHeader>
            <CardContent>
                <Form {...form}>
                    <form
                        method="post"
                        ref={formRef}
                        onSubmit={handleSubmit}
                        className="space-y-6"
                        noValidate
                    >
                        <div className="grid gap-4 lg:grid-cols-2">
                            <InputFormField
                                control={form.control}
                                name="name"
                                label="Nazwa powiadomienia"
                                placeholder="np. Ważne zmiany dla kat. B"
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
                                name="legalScope"
                                label="Zakres aktualności"
                                options={legalScopeOptions}
                                placeholder="Dowolnie"
                                clearOptionText="Dowolnie"
                            />
                            <SingleSelectFormField
                                control={form.control}
                                name="legalImpactLevel"
                                label="Kogo dotyczy zmiana"
                                options={legalImpactLevelOptions}
                                placeholder="Dowolnie"
                                clearOptionText="Dowolnie"
                            />
                            <CheckboxFormField
                                control={form.control}
                                name="importantOnly"
                                label="Informuj tylko o ważnych alertach prawnych"
                            />
                        </div>
                        <div className="flex justify-end">
                            <Button type="submit" disabled={pending}>
                                {pending && <Spinner />}
                                Utwórz powiadomienie
                            </Button>
                        </div>
                    </form>
                </Form>
            </CardContent>
        </Card>
    );
};
