'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';

import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, CheckCircle2, Mail, Repeat2 } from 'lucide-react';
import { useForm } from 'react-hook-form';

import { ErrorBox } from '@/components/ErrorBox';
import { LogoLink } from '@/components/LogoLink';
import { InputFormField } from '@/components/form-fields';
import { EmailInput } from '@/components/inputs/EmailInput';
import { Button } from '@/components/ui/button';
import { Form } from '@/components/ui/form';
import { Spinner } from '@/components/ui/spinner';

import { requestPasswordReset } from './lib/actions';
import {
    passwordResetRequestSchema,
    type PasswordResetRequestFormValues,
} from './lib/schemas';

const defaultValues: PasswordResetRequestFormValues = {
    email: '',
};

export default function ForgotPasswordPage() {
    const [isPending, startTransition] = useTransition();
    const [isSubmitted, setIsSubmitted] = useState(false);
    const [submittedEmail, setSubmittedEmail] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [debugResetUrl, setDebugResetUrl] = useState<string | null>(null);

    const form = useForm<PasswordResetRequestFormValues>({
        resolver: zodResolver(passwordResetRequestSchema),
        defaultValues,
    });

    const handleSubmit = form.handleSubmit(({ email }) => {
        setError(null);
        setDebugResetUrl(null);

        startTransition(async () => {
            const result = await requestPasswordReset(email);
            if (!result.success) {
                setError(result.message);
                return;
            }

            setSubmittedEmail(email);
            setDebugResetUrl(result.debugResetUrl ?? null);
            setIsSubmitted(true);
        });
    });

    return (
        <div className="flex flex-1 flex-col justify-center px-6 py-12 lg:px-12 xl:px-20">
            <div className="mx-auto w-full max-w-md space-y-8">
                <div className="flex w-full items-center justify-between">
                    <LogoLink />

                    <Button variant="link" asChild>
                        <Link href="/logowanie">
                            <ArrowLeft
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                            Powrót do logowania
                        </Link>
                    </Button>
                </div>

                {!isSubmitted ? (
                    <>
                        <div className="space-y-2">
                            <h1 className="text-foreground text-3xl font-bold">
                                Resetuj hasło
                            </h1>
                            <p className="text-muted-foreground">
                                Podaj adres email powiązany z Twoim kontem, a
                                wyślemy Ci link do zresetowania hasła
                            </p>
                        </div>

                        {error && <ErrorBox>{error}</ErrorBox>}

                        <Form {...form}>
                            <form
                                onSubmit={handleSubmit}
                                className="space-y-4"
                                aria-label="Formularz resetowania hasła"
                                noValidate
                            >
                                <InputFormField
                                    control={form.control}
                                    name="email"
                                    label="Adres email"
                                    type="email"
                                    placeholder="jan@example.com"
                                    autoComplete="email"
                                    inputComponent={EmailInput}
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
                                            Wysyłanie...
                                        </>
                                    ) : (
                                        <>
                                            <Mail
                                                className="size-5 shrink-0"
                                                aria-hidden="true"
                                            />
                                            Wyślij link resetujący
                                        </>
                                    )}
                                </Button>
                            </form>
                        </Form>

                        <p className="text-muted-foreground text-center text-sm">
                            Pamiętasz hasło?{' '}
                            <Link
                                href="/logowanie"
                                className="text-primary hover:text-primary/80 font-bold transition-colors"
                            >
                                Zaloguj się
                            </Link>
                        </p>
                    </>
                ) : (
                    <div className="text-center">
                        <div className="bg-primary/10 mx-auto mb-6 flex size-16 items-center justify-center rounded-full">
                            <CheckCircle2
                                className="text-primary size-8 shrink-0"
                                aria-hidden="true"
                            />
                        </div>
                        <h2 className="text-foreground mb-3 text-2xl font-bold">
                            Sprawdź swoją skrzynkę
                        </h2>
                        <p className="text-muted-foreground mb-6">
                            Jeśli konto istnieje, wysłaliśmy link do resetowania
                            hasła na adres{' '}
                            <span className="text-foreground font-bold">
                                {submittedEmail}
                            </span>
                            .
                        </p>

                        {debugResetUrl && (
                            <div className="border-primary/20 bg-primary/10 mb-6 rounded-xl border p-4 text-left text-sm">
                                <p className="font-bold">Tryb developerski</p>
                                <p className="text-muted-foreground mt-1">
                                    Backend działa w trybie debug, więc możesz
                                    użyć linku testowego bez konfiguracji
                                    poczty.
                                </p>
                                <Button
                                    asChild
                                    variant="link"
                                    className="mt-2 px-0"
                                >
                                    <Link href={debugResetUrl}>
                                        Otwórz link resetowania hasła
                                    </Link>
                                </Button>
                            </div>
                        )}

                        <div className="bg-secondary/50 mb-6 rounded-xl p-4 text-sm">
                            <p>
                                Nie otrzymałeś wiadomości? Sprawdź folder spam
                                lub spróbuj ponownie za kilka minut.
                            </p>
                        </div>
                        <Button
                            variant="outline"
                            onClick={() => setIsSubmitted(false)}
                        >
                            Wyślij ponownie
                            <Repeat2
                                className="size-5 shrink-0"
                                aria-hidden="true"
                            />
                        </Button>
                    </div>
                )}
            </div>
        </div>
    );
}
