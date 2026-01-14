'use client';

import { useEffect, useRef } from 'react';

import { ArrowRightIcon } from 'lucide-react';

import { ErrorBox } from '@/components/ErrorBox';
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
import { EmailInput } from '@/components/inputs/EmailInput';
import { PasswordInput } from '@/components/inputs/PasswordInput';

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
                            <FormMessage />
                        </FormItem>
                    )}
                />

                {state.message && (
                    <ErrorBox ref={alertRef}>{state.message}</ErrorBox>
                )}

                <Button
                    type="submit"
                    className="mt-6 w-full"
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

        // <form
        //     ref={formRef}
        //     onSubmit={handleSubmit}
        //     className="space-y-4"
        // >
        //     <FieldGroup>
        //         {/* EMAIL */}
        //         <Field data-invalid={!!form.formState.errors.email}>
        //             <FieldLabel htmlFor="email">Email</FieldLabel>

        //             <Input
        //                 id="email"
        //                 type="email"
        //                 placeholder="jan@example.com"
        //                 autoComplete="email"
        //                 disabled={pending}
        //                 aria-invalid={!!form.formState.errors.email}
        //                 {...form.register('email')}
        //             />

        //             <FieldDescription>
        //                 Użyj adresu, na który zakładane jest konto.
        //             </FieldDescription>

        //             {form.formState.errors.email && (
        //                 <FieldError
        //                     errors={[form.formState.errors.email]}
        //                 />
        //             )}
        //         </Field>

        //         {/* PASSWORD */}
        //         <Field data-invalid={!!form.formState.errors.password}>
        //             <div className="flex items-center justify-between">
        //                 <FieldLabel htmlFor="password">Hasło</FieldLabel>

        //                 <Link
        //                     href="/auth/reset-password"
        //                     className="text-primary text-xs hover:underline"
        //                 >
        //                     Zapomniałeś hasła?
        //                 </Link>
        //             </div>

        //             <div className="relative">
        //                 <Input
        //                     id="password"
        //                     type={showPassword ? 'text' : 'password'}
        //                     placeholder="••••••••"
        //                     autoComplete="current-password"
        //                     disabled={pending}
        //                     aria-invalid={!!form.formState.errors.password}
        //                     {...form.register('password')}
        //                 />

        //                 <Button
        //                     type="button"
        //                     variant="ghost"
        //                     size="circle"
        //                     onClick={() => setShowPassword((v) => !v)}
        //                     className="absolute top-1/2 right-1 -translate-y-1/2"
        //                     aria-label={
        //                         showPassword ? 'Ukryj hasło' : 'Pokaż hasło'
        //                     }
        //                     disabled={pending}
        //                 >
        //                     {showPassword ? (
        //                         <EyeOff
        //                             className="size-4 shrink-0"
        //                             aria-hidden="true"
        //                         />
        //                     ) : (
        //                         <Eye
        //                             className="size-4 shrink-0"
        //                             aria-hidden="true"
        //                         />
        //                     )}
        //                 </Button>
        //             </div>

        //             {form.formState.errors.password && (
        //                 <FieldError
        //                     errors={[form.formState.errors.password]}
        //                 />
        //             )}
        //         </Field>
        //     </FieldGroup>

        //     <Button type="submit" className="w-full" disabled={pending}>
        //         {pending ? (
        //             <>
        //                 <Loader2
        //                     className="mr-2 size-4 animate-spin"
        //                     aria-hidden="true"
        //                 />
        //                 Logowanie…
        //             </>
        //         ) : (
        //             'Zaloguj się'
        //         )}
        //     </Button>
        // </form>
    );
};
