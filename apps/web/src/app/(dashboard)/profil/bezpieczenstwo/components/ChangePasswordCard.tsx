'use client';

import { useState } from 'react';

import { Lock } from 'lucide-react';

import { InputFormField } from '@/components/form-fields';
import { PasswordInput } from '@/components/inputs/PasswordInput';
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

import { changePasswordAction } from '../lib/actions';
import { changePasswordSchema, type ChangePassword } from '../lib/schemas';

const defaultFormValues: ChangePassword = {
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
};

export const ChangePasswordCard = () => {
    const [open, setOpen] = useState(false);

    const { form, formRef, handleSubmit, state, pending } =
        useHookFormActionState({
            action: changePasswordAction,
            schema: changePasswordSchema,
            defaultFormValues,
        });

    const closeForm = () => {
        setOpen(false);
        form.reset(defaultFormValues);
    };

    // A refusal keeps the form open on its message; only a change closes it.
    useFormStateToast(state, { onSuccess: closeForm });

    return (
        <Card className="border-border">
            <CardHeader>
                <CardTitle>Zmiana hasła</CardTitle>
                <CardDescription>
                    Regularnie zmieniaj hasło dla bezpieczeństwa
                </CardDescription>
            </CardHeader>

            <CardContent>
                {!open ? (
                    <Button
                        variant="outline"
                        icon={Lock}
                        onClick={() => setOpen(true)}
                    >
                        Zmień hasło
                    </Button>
                ) : (
                    <Form {...form}>
                        <form
                            ref={formRef}
                            method="post"
                            onSubmit={handleSubmit}
                            className="space-y-4"
                            aria-label="Formularz zmiany hasła"
                            noValidate
                        >
                            <InputFormField
                                control={form.control}
                                name="currentPassword"
                                label="Obecne hasło"
                                inputComponent={PasswordInput}
                                disabled={pending}
                                autoComplete="current-password"
                            />

                            <InputFormField
                                control={form.control}
                                name="newPassword"
                                label="Nowe hasło"
                                inputComponent={PasswordInput}
                                disabled={pending}
                                autoComplete="new-password"
                                description="Minimum 10 znaków"
                            />

                            <InputFormField
                                control={form.control}
                                name="confirmPassword"
                                label="Potwierdź nowe hasło"
                                inputComponent={PasswordInput}
                                disabled={pending}
                                autoComplete="new-password"
                            />

                            <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
                                <Button
                                    type="button"
                                    variant="ghost"
                                    onClick={closeForm}
                                    disabled={pending}
                                    className="w-full sm:w-auto"
                                >
                                    Anuluj
                                </Button>

                                <Button
                                    type="submit"
                                    loading={pending}
                                    className="w-full sm:w-auto"
                                >
                                    Zapisz nowe hasło
                                </Button>
                            </div>
                        </form>
                    </Form>
                )}
            </CardContent>
        </Card>
    );
};
