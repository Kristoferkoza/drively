'use client';

import { useMemo, useState, useTransition } from 'react';
import Link from 'next/link';

import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2, LockKeyhole } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useForm } from 'react-hook-form';

import { ErrorBox } from '@/components/ErrorBox';
import { InputFormField } from '@/components/form-fields';
import { PasswordInput } from '@/components/inputs/PasswordInput';
import { Button } from '@/components/ui/button';
import { Form } from '@/components/ui/form';
import { Spinner } from '@/components/ui/spinner';

import { resetPassword } from '../../../lib/actions';
import {
    createResetPasswordFormSchema,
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
    const t = useTranslations('auth.resetPassword');
    const tErrors = useTranslations('auth.resetPassword.errors');
    const [error, setError] = useState<string | null>(null);
    const [isSubmitted, setIsSubmitted] = useState(false);
    const [isPending, startTransition] = useTransition();

    const schema = useMemo(
        () => createResetPasswordFormSchema(tErrors),
        [tErrors],
    );

    const form = useForm<ResetPasswordFormValues>({
        resolver: zodResolver(schema),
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
                setError(result.message ?? t('errors.submitFailed'));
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
                        className="text-primary size-8"
                        aria-hidden="true"
                    />
                </div>
                <h1 className="text-foreground mb-3 text-3xl font-bold">
                    {t('successTitle')}
                </h1>
                <p className="text-muted-foreground mb-6">
                    {t('successMessage')}
                </p>
                <Button asChild className="w-full">
                    <Link href="/logowanie">{t('goToLogin')}</Link>
                </Button>
            </div>
        );
    }

    return (
        <>
            <div className="space-y-2">
                <h1 className="text-foreground text-3xl font-bold">
                    {t('title')}
                </h1>
                <p className="text-muted-foreground">{t('subtitle')}</p>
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
                        name="newPassword"
                        label={t('newPasswordLabel')}
                        placeholder={t('newPasswordLabel')}
                        autoComplete="new-password"
                        inputComponent={PasswordInput}
                        disabled={isPending}
                    />

                    <InputFormField
                        control={form.control}
                        name="confirmPassword"
                        label={t('confirmPasswordLabel')}
                        placeholder={t('confirmPasswordLabel')}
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
                                {t('saving')}
                            </>
                        ) : (
                            <>
                                <LockKeyhole
                                    className="size-5 shrink-0"
                                    aria-hidden="true"
                                />
                                {t('submit')}
                            </>
                        )}
                    </Button>
                </form>
            </Form>
        </>
    );
};
