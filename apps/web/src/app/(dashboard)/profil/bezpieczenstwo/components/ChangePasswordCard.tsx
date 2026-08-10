'use client';

import { useState } from 'react';

import { zodResolver } from '@hookform/resolvers/zod';
import { Lock } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';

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
import { Spinner } from '@/components/ui/spinner';

import { changePasswordAction } from '../lib/actions';
import { changePasswordSchema, type ChangePassword } from '../lib/schemas';

const defaultFormValues: ChangePassword = {
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
};

export const ChangePasswordCard = () => {
    const [open, setOpen] = useState(false);

    const form = useForm<ChangePassword>({
        resolver: zodResolver(changePasswordSchema),
        defaultValues: defaultFormValues,
    });

    const pending = form.formState.isSubmitting;

    const closeForm = () => {
        setOpen(false);
        form.reset(defaultFormValues);
    };

    const submit = form.handleSubmit(async (values) => {
        try {
            await changePasswordAction(values);
            toast.success('Hasło zostało zmienione');
            closeForm();
        } catch (error) {
            if (error instanceof Error) {
                toast.error(error.message);
            } else {
                toast.error('Nie udało się zmienić hasła');
            }
        }
    });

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
                            method="post"
                            onSubmit={submit}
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
                                    disabled={pending}
                                    className="w-full sm:w-auto"
                                >
                                    {pending && <Spinner />}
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
