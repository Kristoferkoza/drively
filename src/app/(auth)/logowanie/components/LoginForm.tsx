'use client';

import { useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';

import { ArrowRightIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { ErrorBox } from '@/components/ErrorBox';
import { InputFormField } from '@/components/form-fields';
import { EmailInput } from '@/components/inputs/EmailInput';
import { PasswordInput } from '@/components/inputs/PasswordInput';
import { Button } from '@/components/ui/button';
import { Form } from '@/components/ui/form';
import { Spinner } from '@/components/ui/spinner';

import { useFormStateErrorToast } from '@/hooks/useFormStateToast';
import { useHookFormActionState } from '@/hooks/useHookFormActionState';

import { login } from '../lib/actions';
import { createLoginSchema } from '../lib/schemas';

interface LoginFormProps {
    nextPath?: string | null;
}

export const LoginForm = ({ nextPath }: LoginFormProps) => {
    const t = useTranslations('auth.login');
    const tErrors = useTranslations('auth.login.errors');
    const tCommon = useTranslations('common');
    const alertRef = useRef<HTMLDivElement>(null);

    const schema = useMemo(() => createLoginSchema(tErrors), [tErrors]);

    const { form, formRef, handleSubmit, pending, state } =
        useHookFormActionState({
            action: login,
            schema,
            defaultFormValues: {
                email: '',
                password: '',
            },
        });

    useFormStateErrorToast(state);

    useEffect(() => {
        if (pending || !state.message) return;

        // Focus error box alert for screen readers
        const alert = alertRef.current;
        if (!alert) return;

        alert.tabIndex = 0;
        alert.focus();
        alert.tabIndex = -1;
    }, [pending, state.message]);

    return (
        <Form {...form}>
            <form
                onSubmit={handleSubmit}
                className="space-y-4"
                ref={formRef}
                aria-label={t('formAriaLabel')}
                noValidate
            >
                {nextPath && (
                    <input type="hidden" name="next" value={nextPath} />
                )}

                <InputFormField
                    control={form.control}
                    name="email"
                    label={t('emailLabel')}
                    showLabel={false}
                    placeholder={t('emailLabel')}
                    autoComplete="email"
                    inputComponent={EmailInput}
                />

                <InputFormField
                    control={form.control}
                    name="password"
                    label={t('passwordLabel')}
                    showLabel={false}
                    placeholder={t('passwordPlaceholder')}
                    autoComplete="current-password"
                    inputComponent={PasswordInput}
                    messageClassName="m-0"
                />

                <div className="flex justify-end">
                    <Link
                        href="/zapomnialem-hasla"
                        className="text-primary hover:text-primary/80 text-sm whitespace-nowrap transition-colors"
                    >
                        {t('forgotPasswordLink')}
                    </Link>
                </div>

                {state.message && (
                    <ErrorBox ref={alertRef}>{state.message}</ErrorBox>
                )}

                <Button type="submit" className="w-full" disabled={pending}>
                    {tCommon('signIn')}
                    {pending ? (
                        <Spinner />
                    ) : (
                        <ArrowRightIcon
                            className="size-4 shrink-0"
                            aria-hidden="true"
                        />
                    )}
                </Button>
            </form>
        </Form>
    );
};
