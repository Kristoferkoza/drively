'use client';

import { useMemo, useState, useTransition } from 'react';
import Link from 'next/link';

import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, CheckCircle2, Mail, Repeat2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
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
    createPasswordResetRequestSchema,
    type PasswordResetRequestFormValues,
} from './lib/schemas';

const defaultValues: PasswordResetRequestFormValues = {
    email: '',
};

export default function ForgotPasswordPage() {
    const t = useTranslations('auth.forgotPassword');
    const tErrors = useTranslations('auth.forgotPassword.errors');
    const tCommon = useTranslations('common');
    const [isPending, startTransition] = useTransition();
    const [isSubmitted, setIsSubmitted] = useState(false);
    const [submittedEmail, setSubmittedEmail] = useState('');
    const [error, setError] = useState<string | null>(null);

    const schema = useMemo(
        () => createPasswordResetRequestSchema(tErrors),
        [tErrors],
    );

    const form = useForm<PasswordResetRequestFormValues>({
        resolver: zodResolver(schema),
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
        <div className="flex min-h-full flex-col justify-center px-6 py-12 lg:px-12 xl:px-20">
            <div className="mx-auto w-full max-w-md space-y-8">
                <div className="flex w-full items-center justify-between">
                    <LogoLink />

                    <Button variant="link" asChild>
                        <Link href="/logowanie">
                            <ArrowLeft
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                            {t('backToLogin')}
                        </Link>
                    </Button>
                </div>

                {!isSubmitted ? (
                    <>
                        <div className="space-y-2">
                            <h1 className="text-foreground text-3xl font-bold">
                                {t('title')}
                            </h1>
                            <p className="text-muted-foreground">
                                {t('subtitle')}
                            </p>
                        </div>

                        {error && <ErrorBox>{error}</ErrorBox>}

                        <Form {...form}>
                            <form
                                onSubmit={handleSubmit}
                                className="space-y-4"
                                aria-label={t('formAriaLabel')}
                                noValidate
                            >
                                <InputFormField
                                    control={form.control}
                                    name="email"
                                    label={t('emailLabel')}
                                    type="email"
                                    placeholder={t('emailPlaceholder')}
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
                                            {t('sending')}
                                        </>
                                    ) : (
                                        <>
                                            <Mail
                                                className="size-5 shrink-0"
                                                aria-hidden="true"
                                            />
                                            {t('submit')}
                                        </>
                                    )}
                                </Button>
                            </form>
                        </Form>

                        <p className="text-muted-foreground text-center text-sm">
                            {t('rememberPassword')}{' '}
                            <Link
                                href="/logowanie"
                                className="text-primary hover:text-primary/80 font-bold transition-colors"
                            >
                                {tCommon('signIn')}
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
                            {t('successTitle')}
                        </h2>
                        <p className="text-muted-foreground mb-6">
                            {t.rich('successMessage', {
                                email: submittedEmail,
                                bold: (chunks) => (
                                    <span className="text-foreground font-bold">
                                        {chunks}
                                    </span>
                                ),
                            })}
                        </p>

                        <div className="bg-secondary/50 mb-6 rounded-xl p-4 text-sm">
                            <p>{t('notReceivedHint')}</p>
                        </div>
                        <Button
                            variant="outline"
                            onClick={() => setIsSubmitted(false)}
                        >
                            {t('resendCta')}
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
