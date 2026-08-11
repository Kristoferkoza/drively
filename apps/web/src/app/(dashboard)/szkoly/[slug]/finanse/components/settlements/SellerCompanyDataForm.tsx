'use client';

import { useEffect } from 'react';

import { Save } from 'lucide-react';

import { InputFormField } from '@/components/form-fields';
import { Button } from '@/components/ui/button';
import { Form } from '@/components/ui/form';

import { useFormStateToast } from '@/hooks/useFormStateToast';
import { useHookFormActionState } from '@/hooks/useHookFormActionState';
import { applyFieldErrors } from '@/lib/forms/applyFieldErrors';

import { submitSellerCompanyDataAction } from '../../lib/seller-account-actions';
import { sellerCompanyDataSchema } from '../../lib/seller-account-schemas';

interface SellerCompanyDataFormProps {
    schoolSlug: string;
    taxId: string;
    registryId: string;
    bankAccount: string;
}

export const SellerCompanyDataForm = ({
    schoolSlug,
    taxId,
    registryId,
    bankAccount,
}: SellerCompanyDataFormProps) => {
    const { form, formRef, handleSubmit, state, pending } =
        useHookFormActionState({
            action: submitSellerCompanyDataAction,
            schema: sellerCompanyDataSchema,
            defaultFormValues: {
                schoolSlug,
                taxId,
                registryId,
                bankAccount,
            },
        });

    useFormStateToast(state);

    // The backend checks the checksums, so its message is the one worth reading,
    // and it belongs on the field it is about rather than in a toast that says
    // "check the data" and leaves the reader to guess which number is wrong.
    useEffect(() => {
        applyFieldErrors(form, state.fieldErrors, {
            taxId: 'taxId',
            registryId: 'registryId',
            bankAccount: 'bankAccount',
        });
    }, [form, state]);

    return (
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
                        name="taxId"
                        label="NIP"
                        placeholder="000-000-00-00"
                        disabled={pending}
                    />
                    <InputFormField
                        control={form.control}
                        name="registryId"
                        label="REGON"
                        placeholder="000000000"
                        disabled={pending}
                    />
                    <InputFormField
                        control={form.control}
                        name="bankAccount"
                        label="Numer rachunku"
                        placeholder="PL00 0000 0000 0000 0000 0000 0000"
                        disabled={pending}
                    />
                </div>

                <div className="flex sm:justify-end">
                    <Button
                        type="submit"
                        className="w-full sm:w-auto"
                        icon={Save}
                        loading={pending}
                    >
                        Zapisz dane firmy
                    </Button>
                </div>
            </form>
        </Form>
    );
};
