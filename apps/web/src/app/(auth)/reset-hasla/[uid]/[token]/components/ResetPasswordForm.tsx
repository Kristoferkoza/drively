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

import { AuthResult } from '../../../../components/AuthResult';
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
            <AuthResult
                icon={CheckCircle2}
                title="Hasło zostało zmienione"
                description="Możesz teraz zalogować się przy użyciu nowego hasła."
            >
                <Button asChild className="w-full">
                    <Link href="/logowanie">Przejdź do logowania</Link>
                </Button>
            </AuthResult>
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

            {error && (
                <div className="space-y-3">
                    <ErrorBox>{error}</ErrorBox>

                    {/* A rejected link cannot be salvaged by retyping the
                        password, so the screen offers the only move that gets
                        the reader anywhere: ask for a fresh one. */}
                    <Button variant="outline" asChild className="w-full">
                        <Link href="/zapomnialem-hasla">
                            Poproś o nowy link
                        </Link>
                    </Button>
                </div>
            )}

            <Form {...form}>
                <form
                    method="post"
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
                        icon={LockKeyhole}
                        iconClassName="size-5"
                        loading={isPending}
                    >
                        {isPending ? 'Zapisywanie...' : 'Zmień hasło'}
                    </Button>
                </form>
            </Form>
        </>
    );
};
