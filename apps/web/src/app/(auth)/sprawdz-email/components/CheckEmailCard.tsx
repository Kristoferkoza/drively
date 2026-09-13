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

import { createNextPathHref } from '@/lib/auth/next-path';
import { authRoutes } from '@/lib/routes';

import { AuthResult } from '../../components/AuthResult';
import { requestPublicEmailVerificationAction } from '../actions';
import {
    emailVerificationRequestSchema,
    type EmailVerificationRequestData,
    type EmailVerificationRequestInput,
} from '../schemas';

interface CheckEmailCardProps {
    initialEmail?: string;
    nextPath?: string | null;
}

export const CheckEmailCard = ({
    initialEmail = '',
    nextPath,
}: CheckEmailCardProps) => {
    const [message, setMessage] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [pending, startTransition] = useTransition();

    const loginHref = nextPath
        ? createNextPathHref(authRoutes.login.format(), nextPath)
        : authRoutes.login.format();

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
        });
    });

    return (
        <AuthResult
            icon={MailCheck}
            title={
                <>
                    Potwierdź adres{' '}
                    <span className="whitespace-nowrap">e-mail</span>
                </>
            }
            description="Wysłaliśmy link aktywacyjny na podany adres. Konto będzie dostępne dopiero po potwierdzeniu e-maila."
        >
            <Form {...form}>
                <form
                    method="post"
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

                    {error && <ErrorBox>{error}</ErrorBox>}

                    {message && (
                        <div className="text-success-text rounded-md border border-green-600/20 bg-green-600/5 p-4 text-sm">
                            {message}
                        </div>
                    )}

                    <Button
                        type="submit"
                        className="w-full"
                        icon={Repeat2}
                        loading={pending}
                    >
                        {pending ? 'Wysyłanie...' : 'Wyślij link ponownie'}
                    </Button>

                    <Button variant="outline" asChild className="w-full">
                        <Link href={loginHref}>Przejdź do logowania</Link>
                    </Button>
                </form>
            </Form>
        </AuthResult>
    );
};
