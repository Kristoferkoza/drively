'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';

import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2, LockKeyhole } from 'lucide-react';
import { useForm } from 'react-hook-form';

import { ErrorBox } from '@/components/ErrorBox';
import { InputFormField } from '@/components/form-fields';
import { PasswordInput } from '@/components/inputs/PasswordInput';
import { Button } from '@/components/ui/button';
import { Form } from '@/components/ui/form';
import { Spinner } from '@/components/ui/spinner';

import { resetPassword } from '../../../lib/actions';
import {
    resetPasswordFormSchema,
    type ResetPasswordFormValues,
} from '../../../lib/schemas';

interface ResetPasswordFormProps {
    uid: string;
    token: string;
}

const defaultValues: ResetPasswordFormValues = {
    newPassword: '',
    confirmPassword: '',
};

export const ResetPasswordForm = ({ uid, token }: ResetPasswordFormProps) => {
    const [error, setError] = useState<string | null>(null);
    const [isSubmitted, setIsSubmitted] = useState(false);
    const [isPending, startTransition] = useTransition();

    const form = useForm<ResetPasswordFormValues>({
        resolver: zodResolver(resetPasswordFormSchema),
        defaultValues,
    });

    const handleSubmit = form.handleSubmit((values) => {
        setError(null);

        startTransition(async () => {
            const result = await resetPassword({
                uid,
                token,
                ...values,
            });

            if (!result.success) {
                setError(
                    result.message ?? 'Nie udało się ustawić nowego hasła.',
                );
                return;
            }

            setIsSubmitted(true);
        });
    });

    if (isSubmitted) {
        return (
            <div className="text-center">
                <div className="bg-primary/10 mx-auto mb-6 flex size-16 items-center justify-center rounded-full">
                    <CheckCircle2
                        className="text-primary-text size-8"
                        aria-hidden="true"
                    />
                </div>
                <h1 className="text-foreground mb-3 text-3xl font-bold">
                    Hasło zostało zmienione
                </h1>
                <p className="text-muted-foreground mb-6">
                    Możesz teraz zalogować się przy użyciu nowego hasła.
                </p>
                <Button asChild className="w-full">
                    <Link href="/logowanie">Przejdź do logowania</Link>
                </Button>
            </div>
        );
    }

    return (
        <>
            <div className="space-y-2">
                <h1 className="text-foreground text-3xl font-bold">
                    Ustaw nowe hasło
                </h1>
                <p className="text-muted-foreground">
                    Wpisz nowe hasło do swojego konta. Hasło musi mieć co
                    najmniej 10 znaków.
                </p>
            </div>

            {error && <ErrorBox>{error}</ErrorBox>}

            <Form {...form}>
                <form
                    onSubmit={handleSubmit}
                    className="space-y-4"
                    aria-label="Formularz ustawienia nowego hasła"
                    noValidate
                >
                    <InputFormField
                        control={form.control}
                        name="newPassword"
                        label="Nowe hasło"
                        placeholder="Nowe hasło"
                        autoComplete="new-password"
                        inputComponent={PasswordInput}
                        disabled={isPending}
                    />

                    <InputFormField
                        control={form.control}
                        name="confirmPassword"
                        label="Powtórz nowe hasło"
                        placeholder="Powtórz nowe hasło"
                        autoComplete="new-password"
                        inputComponent={PasswordInput}
                        disabled={isPending}
                    />

                    <Button
                        type="submit"
                        className="w-full"
                        disabled={isPending}
                    >
                        {isPending ? (
                            <>
                                <Spinner />
                                Zapisywanie...
                            </>
                        ) : (
                            <>
                                <LockKeyhole
                                    className="size-5 shrink-0"
                                    aria-hidden="true"
                                />
                                Zmień hasło
                            </>
                        )}
                    </Button>
                </form>
            </Form>
        </>
    );
};
