'use client';

import { useMemo, useState, useTransition } from 'react';
import Link from 'next/link';

import { zodResolver } from '@hookform/resolvers/zod';
import { MailCheck, Repeat2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useForm } from 'react-hook-form';

import { ErrorBox } from '@/components/ErrorBox';
import { InputFormField } from '@/components/form-fields';
import { EmailInput } from '@/components/inputs/EmailInput';
import { Button } from '@/components/ui/button';
import { Form } from '@/components/ui/form';
import { Spinner } from '@/components/ui/spinner';

import { requestPublicEmailVerificationAction } from '../actions';
import {
    createEmailVerificationRequestSchema,
    type EmailVerificationRequestData,
    type EmailVerificationRequestInput,
} from '../schemas';

interface CheckEmailCardProps {
    initialEmail?: string;
}

export const CheckEmailCard = ({ initialEmail = '' }: CheckEmailCardProps) => {
    const t = useTranslations('auth.checkEmail');
    const tErrors = useTranslations('auth.checkEmail.errors');
    const [message, setMessage] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [pending, startTransition] = useTransition();

    const schema = useMemo(
        () => createEmailVerificationRequestSchema(tErrors),
        [tErrors],
    );

    const form = useForm<
        EmailVerificationRequestInput,
        unknown,
        EmailVerificationRequestData
    >({
        resolver: zodResolver(schema),
        defaultValues: { email: initialEmail },
    });

    const handleResend = form.handleSubmit(({ email }) => {
        setMessage(null);
        setError(null);
        startTransition(async () => {
            const result = await requestPublicEmailVerificationAction(email);
            if (!result.success) {
                setError(result.message ?? t('errors.resendFailed'));
                return;
            }

            setMessage(result.message ?? t('resendSuccessDefault'));
        });
    });

    return (
        <div className="text-center">
            <div className="bg-primary/10 mx-auto mb-6 flex size-16 items-center justify-center rounded-full">
                <MailCheck className="text-primary size-8" aria-hidden="true" />
            </div>

            <h1 className="text-foreground mb-3 text-3xl font-bold">
                {t('title')}
            </h1>
            <p className="text-muted-foreground mb-6">{t('subtitle')}</p>

            <Form {...form}>
                <form
                    onSubmit={handleResend}
                    className="space-y-4 text-left"
                    aria-label={t('formAriaLabel')}
                    noValidate
                >
                    <InputFormField
                        control={form.control}
                        name="email"
                        label={t('emailLabel')}
                        type="email"
                        placeholder={t('emailPlaceholder')}
                        disabled={pending}
                        inputComponent={EmailInput}
                    />

                    {error && <ErrorBox>{error}</ErrorBox>}

                    {message && (
                        <div className="text-success-text rounded-xl border border-green-600/20 bg-green-600/5 p-4 text-sm">
                            {message}
                        </div>
                    )}

                    <Button type="submit" className="w-full" disabled={pending}>
                        {pending ? (
                            <>
                                <Spinner />
                                {t('sending')}
                            </>
                        ) : (
                            <>
                                <Repeat2
                                    className="size-4 shrink-0"
                                    aria-hidden="true"
                                />
                                {t('resendCta')}
                            </>
                        )}
                    </Button>

                    <Button variant="outline" asChild className="w-full">
                        <Link href="/logowanie">{t('goToLogin')}</Link>
                    </Button>
                </form>
            </Form>
        </div>
    );
};
