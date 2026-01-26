'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';

import { ArrowRightIcon } from 'lucide-react';

import { ErrorBox } from '@/components/ErrorBox';
import { EmailInput } from '@/components/inputs/EmailInput';
import { PasswordInput } from '@/components/inputs/PasswordInput';
import { Button } from '@/components/ui/button';
import {
    Form,
    FormControl,
    FormField,
    FormItem,
    FormMessage,
} from '@/components/ui/form';
import { Spinner } from '@/components/ui/spinner';

import { useFormStateErrorToast } from '@/hooks/useFormStateToast';
import { useHookFormActionState } from '@/hooks/useHookFormActionState';

import { login } from '../lib/actions';
import { loginSchema } from '../lib/schemas';

export const LoginForm = () => {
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
                aria-label="Formularz logowania"
            >
                <FormField
                    control={form.control}
                    name="email"
                    render={({ field }) => (
                        <FormItem>
                            <FormControl>
                                <EmailInput
                                    placeholder="Adres e-mail"
                                    {...field}
                                />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />
                <FormField
                    control={form.control}
                    name="password"
                    render={({ field }) => (
                        <FormItem>
                            <FormControl>
                                <PasswordInput
                                    placeholder="Twoje hasło"
                                    {...field}
                                />
                            </FormControl>

                            <div className="flex items-center justify-between gap-2">
                                <div className="min-w-0 flex-1">
                                    <FormMessage className="m-0" />
                                </div>

                                <Link
                                    href="/zapomnialem-hasla"
                                    className="text-primary hover:text-primary/80 text-sm whitespace-nowrap transition-colors"
                                >
                                    Zapomniałeś hasła?
                                </Link>
                            </div>
                        </FormItem>
                    )}
                />

                {state.message && (
                    <ErrorBox ref={alertRef}>{state.message}</ErrorBox>
                )}

                <Button
                    type="submit"
                    className="mt-4 w-full"
                    disabled={pending}
                >
                    Zaloguj się
                    {pending ? (
                        <Spinner className="size-4" />
                    ) : (
                        <ArrowRightIcon className="size-4" aria-hidden="true" />
                    )}
                </Button>
            </form>
        </Form>
    );
};
