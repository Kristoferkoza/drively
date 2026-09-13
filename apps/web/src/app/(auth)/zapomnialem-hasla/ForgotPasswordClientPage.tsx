'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';

import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2, Mail, Repeat2 } from 'lucide-react';
import { useForm } from 'react-hook-form';

import { ErrorBox } from '@/components/ErrorBox';
import { InputFormField } from '@/components/form-fields';
import { EmailInput } from '@/components/inputs/EmailInput';
import { Button } from '@/components/ui/button';
import { Form } from '@/components/ui/form';

import { authRoutes } from '@/lib/routes';

import { AuthResult } from '../components/AuthResult';
import { AuthScreen } from '../components/AuthScreen';
import { AuthTopBar } from '../components/AuthTopBar';
import { requestPasswordReset } from './lib/actions';
import {
    passwordResetRequestSchema,
    type PasswordResetRequestFormValues,
} from './lib/schemas';

const defaultValues: PasswordResetRequestFormValues = {
    email: '',
};

export const ForgotPasswordClientPage = () => {
    const [isPending, startTransition] = useTransition();
    const [isSubmitted, setIsSubmitted] = useState(false);
    const [submittedEmail, setSubmittedEmail] = useState('');
    const [error, setError] = useState<string | null>(null);

    const form = useForm<PasswordResetRequestFormValues>({
        resolver: zodResolver(passwordResetRequestSchema),
        defaultValues,
    });

    const handleSubmit = form.handleSubmit(({ email }) => {
        setError(null);
        startTransition(async () => {
            const result = await requestPasswordReset(email);
            if (!result.success) {
                setError(result.message);
                return;
            }

            setSubmittedEmail(email);
            setIsSubmitted(true);
        });
    });

    return (
        <AuthScreen>
            <AuthTopBar />

            {!isSubmitted ? (
                <>
                    <div className="space-y-2">
                        <h1 className="text-foreground text-3xl font-bold">
                            Resetuj hasło
                        </h1>
                        <p className="text-muted-foreground">
                            Podaj adres e-mail powiązany z Twoim kontem, a
                            wyślemy Ci link do zresetowania hasła
                        </p>
                    </div>

                    {error && <ErrorBox>{error}</ErrorBox>}

                    <Form {...form}>
                        <form
                            method="post"
                            onSubmit={handleSubmit}
                            className="space-y-4"
                            aria-label="Formularz resetowania hasła"
                            noValidate
                        >
                            <InputFormField
                                control={form.control}
                                name="email"
                                label="Adres e-mail"
                                type="email"
                                placeholder="jan@example.com"
                                autoComplete="email"
                                inputComponent={EmailInput}
                                disabled={isPending}
                            />

                            <Button
                                type="submit"
                                className="w-full"
                                icon={Mail}
                                iconClassName="size-5"
                                loading={isPending}
                            >
                                {isPending
                                    ? 'Wysyłanie...'
                                    : 'Wyślij link resetujący'}
                            </Button>
                        </form>
                    </Form>

                    <p className="text-muted-foreground text-center text-sm">
                        Pamiętasz hasło?{' '}
                        <Link
                            href={authRoutes.login.format()}
                            // The answer at the end of a sentence: padding
                            // would stretch the line, so the reach grows around it.
                            className="text-primary-text hover:text-primary-text/80 relative font-bold transition-colors max-sm:after:absolute max-sm:after:-inset-x-2 max-sm:after:-inset-y-[13px] max-sm:after:content-['']"
                        >
                            Zaloguj się
                        </Link>
                    </p>
                </>
            ) : (
                <AuthResult
                    icon={CheckCircle2}
                    title="Sprawdź swoją skrzynkę"
                    description={
                        <>
                            Jeśli konto istnieje, wysłaliśmy link do resetowania
                            hasła na adres{' '}
                            <span className="text-foreground font-bold">
                                {submittedEmail}
                            </span>
                            .
                        </>
                    }
                >
                    <div className="bg-secondary/50 mb-6 rounded-md p-4 text-sm">
                        <p>
                            Wiadomość nie dotarła? Sprawdź folder spam lub
                            spróbuj ponownie za kilka minut.
                        </p>
                    </div>
                    <Button
                        variant="outline"
                        icon={Repeat2}
                        iconPosition="end"
                        iconClassName="size-5 shrink-0"
                        onClick={() => setIsSubmitted(false)}
                    >
                        Wyślij ponownie
                    </Button>
                </AuthResult>
            )}
        </AuthScreen>
    );
};
