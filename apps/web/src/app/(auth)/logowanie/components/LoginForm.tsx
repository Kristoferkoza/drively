'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';

import { ArrowRightIcon } from 'lucide-react';

import { ErrorBox } from '@/components/ErrorBox';
import { InputFormField } from '@/components/form-fields';
import { EmailInput } from '@/components/inputs/EmailInput';
import { PasswordInput } from '@/components/inputs/PasswordInput';
import { Button } from '@/components/ui/button';
import { Form } from '@/components/ui/form';

import { useFormStateErrorToast } from '@/hooks/use-form-state-toast';
import { useHookFormActionState } from '@/hooks/use-hook-form-action-state';
import { authRoutes } from '@/lib/routes';

import {
    rememberPasswordResetEmail,
    takePasswordResetEmail,
} from '../../lib/password-reset-email';
import { login } from '../lib/actions';
import { loginSchema } from '../lib/schemas';

interface LoginFormProps {
    nextPath?: string | null;
}

export const LoginForm = ({ nextPath }: LoginFormProps) => {
    const alertRef = useRef<HTMLDivElement>(null);

    const { form, formRef, handleSubmit, pending, state } =
        useHookFormActionState({
            action: login,
            schema: loginSchema,
            defaultFormValues: {
                email: '',
                password: '',
            },
        });

    useFormStateErrorToast(state);

    // A leftover from a reset page that never opened must not prefill it for the next person.
    useEffect(() => {
        takePasswordResetEmail();
    }, []);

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
                method="post"
                onSubmit={handleSubmit}
                className="space-y-4"
                ref={formRef}
                aria-label="Formularz logowania"
                noValidate
            >
                {nextPath && (
                    <input type="hidden" name="next" value={nextPath} />
                )}

                {/* Visible labels, like every other auth screen: a placeholder
                    leaves the field unnamed the moment it is filled in. */}
                <InputFormField
                    control={form.control}
                    name="email"
                    label="Adres e-mail"
                    placeholder="jan@example.com"
                    autoComplete="email"
                    inputComponent={EmailInput}
                />

                <InputFormField
                    control={form.control}
                    name="password"
                    label="Hasło"
                    autoComplete="current-password"
                    inputComponent={PasswordInput}
                    messageClassName="m-0"
                />

                <div className="flex justify-end">
                    <Link
                        href={authRoutes.forgotPassword.format()}
                        onClick={() =>
                            rememberPasswordResetEmail(form.getValues('email'))
                        }
                        className="text-primary-text hover:text-primary-text/80 inline-flex items-center text-sm whitespace-nowrap transition-colors max-sm:min-h-11"
                    >
                        Nie pamiętasz hasła?
                    </Link>
                </div>

                {state.message && (
                    <ErrorBox ref={alertRef}>{state.message}</ErrorBox>
                )}

                <Button
                    type="submit"
                    className="w-full"
                    icon={ArrowRightIcon}
                    iconPosition="end"
                    loading={pending}
                >
                    Zaloguj się
                </Button>
            </form>
        </Form>
    );
};
