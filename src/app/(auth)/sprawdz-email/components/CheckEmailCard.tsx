'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';

import { zodResolver } from '@hookform/resolvers/zod';
import { MailCheck, Repeat2 } from 'lucide-react';
import { useForm } from 'react-hook-form';

import { ErrorBox } from '@/components/ErrorBox';
import { InputFormField } from '@/components/form-fields';
import { EmailInput } from '@/components/inputs/EmailInput';
import { Button } from '@/components/ui/button';
import { Form } from '@/components/ui/form';
import { Spinner } from '@/components/ui/spinner';

import { requestPublicEmailVerificationAction } from '../actions';
import {
    emailVerificationRequestSchema,
    type EmailVerificationRequestData,
    type EmailVerificationRequestInput,
} from '../schemas';

interface CheckEmailCardProps {
    initialEmail?: string;
}

export const CheckEmailCard = ({ initialEmail = '' }: CheckEmailCardProps) => {
    const [message, setMessage] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [debugUrl, setDebugUrl] = useState<string | null>(null);
    const [pending, startTransition] = useTransition();

    const form = useForm<
        EmailVerificationRequestInput,
        unknown,
        EmailVerificationRequestData
    >({
        resolver: zodResolver(emailVerificationRequestSchema),
        defaultValues: { email: initialEmail },
    });

    const handleResend = form.handleSubmit(({ email }) => {
        setMessage(null);
        setError(null);
        setDebugUrl(null);

        startTransition(async () => {
            const result = await requestPublicEmailVerificationAction(email);
            if (!result.success) {
                setError(
                    result.message ??
                        'Nie udało się wysłać linku weryfikacyjnego.',
                );
                return;
            }

            setMessage(
                result.message ??
                    'Jeśli konto wymaga weryfikacji, wysłaliśmy link potwierdzający.',
            );
            setDebugUrl(result.debugEmailVerificationUrl ?? null);
        });
    });

    return (
        <div className="text-center">
            <div className="bg-primary/10 mx-auto mb-6 flex size-16 items-center justify-center rounded-full">
                <MailCheck className="text-primary size-8" aria-hidden="true" />
            </div>

            <h1 className="text-foreground mb-3 text-3xl font-bold">
                Potwierdź adres e-mail
            </h1>
            <p className="text-muted-foreground mb-6">
                Wysłaliśmy link aktywacyjny na podany adres. Konto będzie
                dostępne dopiero po potwierdzeniu e-maila.
            </p>

            <Form {...form}>
                <form
                    onSubmit={handleResend}
                    className="space-y-4 text-left"
                    aria-label="Formularz ponownej wysyłki linku weryfikacyjnego"
                    noValidate
                >
                    <InputFormField
                        control={form.control}
                        name="email"
                        label="Adres e-mail"
                        type="email"
                        placeholder="jan@example.com"
                        disabled={pending}
                        inputComponent={EmailInput}
                    />

                    {error ? <ErrorBox>{error}</ErrorBox> : null}

                    {message ? (
                        <div className="rounded-xl border border-green-600/20 bg-green-600/5 p-4 text-sm text-green-700">
                            {message}
                        </div>
                    ) : null}

                    {debugUrl ? (
                        <a
                            href={debugUrl}
                            className="text-primary block text-xs break-all underline underline-offset-4"
                        >
                            Link testowy: {debugUrl}
                        </a>
                    ) : null}

                    <Button type="submit" className="w-full" disabled={pending}>
                        {pending ? (
                            <>
                                <Spinner />
                                Wysyłanie...
                            </>
                        ) : (
                            <>
                                <Repeat2
                                    className="size-4 shrink-0"
                                    aria-hidden="true"
                                />
                                Wyślij link ponownie
                            </>
                        )}
                    </Button>

                    <Button variant="outline" asChild className="w-full">
                        <Link href="/logowanie">Przejdź do logowania</Link>
                    </Button>
                </form>
            </Form>
        </div>
    );
};
