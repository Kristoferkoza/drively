'use client';

import { Plus } from 'lucide-react';

import { InputFormField } from '@/components/form-fields';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Form } from '@/components/ui/form';

import { useFormStateToast } from '@/hooks/use-form-state-toast';
import { useHookFormActionState } from '@/hooks/use-hook-form-action-state';

import { createSchoolBranchAction } from '../../lib/branches/actions';
import { schoolBranchCreateSchema } from '../../lib/branches/schemas';

interface SchoolBranchFormProps {
    schoolSlug: string;
}

export const SchoolBranchForm = ({ schoolSlug }: SchoolBranchFormProps) => {
    const { form, formRef, handleSubmit, state, pending } =
        useHookFormActionState({
            action: createSchoolBranchAction,
            schema: schoolBranchCreateSchema,
            defaultFormValues: {
                schoolSlug,
                name: '',
                street: '',
                postalCode: '',
                city: '',
            },
        });

    useFormStateToast(state);

    return (
        <Card>
            <CardHeader>
                <CardTitle as="h3">Dodaj oddział</CardTitle>
                <CardDescription>
                    Oddział to fizyczna lokalizacja szkoły. Pojazdy, jazdy i
                    kursanci należą do jednego oddziału, a pracownikom można
                    zawęzić dostęp do wybranych.
                </CardDescription>
            </CardHeader>

            <CardContent>
                <Form {...form}>
                    <form
                        method="post"
                        ref={formRef}
                        onSubmit={handleSubmit}
                        className="space-y-4"
                        noValidate
                    >
                        <input
                            type="hidden"
                            value={schoolSlug}
                            {...form.register('schoolSlug')}
                        />

                        <div className="grid gap-4 sm:grid-cols-2">
                            <InputFormField
                                control={form.control}
                                name="name"
                                label="Nazwa oddziału"
                                placeholder="np. Mokotów"
                                disabled={pending}
                            />
                            <InputFormField
                                control={form.control}
                                name="street"
                                label="Ulica i numer"
                                placeholder="np. Puławska 12"
                                disabled={pending}
                            />
                            <InputFormField
                                control={form.control}
                                name="postalCode"
                                label="Kod pocztowy"
                                placeholder="00-000"
                                disabled={pending}
                            />
                            <InputFormField
                                control={form.control}
                                name="city"
                                label="Miasto"
                                placeholder="np. Warszawa"
                                disabled={pending}
                            />
                        </div>

                        <div className="flex sm:justify-end">
                            <Button
                                type="submit"
                                className="w-full sm:w-auto"
                                icon={Plus}
                                loading={pending}
                            >
                                Dodaj oddział
                            </Button>
                        </div>
                    </form>
                </Form>
            </CardContent>
        </Card>
    );
};
