'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';

import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2, LockKeyhole } from 'lucide-react';
import { useForm } from 'react-hook-form';

import { ErrorBox } from '@/components/ErrorBox';
import { Heading } from '@/components/Heading';
import { InputFormField } from '@/components/form-fields';
import { PasswordInput } from '@/components/inputs/PasswordInput';
import { Button } from '@/components/ui/button';
import { Form } from '@/components/ui/form';

import { BRAND_NAME } from '@/lib/brand';
import { authRoutes } from '@/lib/routes';

import { AuthResult } from '../../../../components/AuthResult';
import { acceptSchoolInvitation, resetPassword } from '../../../lib/actions';
import {
    resetPasswordFormSchema,
    type ResetPasswordFormValues,
} from '../../../lib/schemas';

// Two links end on this form: a reset is somebody getting back into an account
// they had, an invitation is somebody meeting an account their school made. Same
// fields, different words and a different endpoint.
type SetPasswordVariant = 'reset' | 'invitation';

const COPY = {
    reset: {
        heading: 'Ustaw nowe hasło',
        intro: 'Wpisz nowe hasło do swojego konta. Hasło musi mieć co najmniej 10 znaków.',
        submit: resetPassword,
        failure: 'Nie udało się ustawić nowego hasła.',
        successTitle: 'Hasło zostało zmienione',
        successDescription:
            'Możesz teraz zalogować się przy użyciu nowego hasła.',
        recoveryHref: authRoutes.forgotPassword.format(),
        recoveryLabel: 'Poproś o nowy link',
        button: 'Zmień hasło',
    },
    invitation: {
        heading: 'Ustaw hasło do swojego konta',
        intro: `Twoja szkoła jazdy założyła Ci konto w ${BRAND_NAME}. Ustaw hasło, żeby zobaczyć swój harmonogram jazd, dokumenty i uzgodnione wpłaty. Hasło musi mieć co najmniej 10 znaków.`,
        submit: acceptSchoolInvitation,
        failure: 'Nie udało się ustawić hasła.',
        successTitle: 'Konto jest gotowe',
        successDescription:
            'Możesz teraz zalogować się przy użyciu ustawionego hasła.',
        // Not the reset form: this person has no password to have forgotten,
        // and their link comes from the school, so the school is who reissues
        // it.
        recoveryHref: authRoutes.login.format(),
        recoveryLabel: 'Przejdź do logowania',
        button: 'Ustaw hasło',
    },
} as const;

interface ResetPasswordFormProps {
    uid: string;
    token: string;
    variant?: SetPasswordVariant;
    /** The backend's refusal when the page opened: the link is dead, so there is no form. */
    rejection: string | null;
}

const defaultValues: ResetPasswordFormValues = {
    newPassword: '',
    confirmPassword: '',
};

export const ResetPasswordForm = ({
    uid,
    token,
    variant = 'reset',
    rejection,
}: ResetPasswordFormProps) => {
    const copy = variant === 'invitation' ? COPY.invitation : COPY.reset;
    const [error, setError] = useState<string | null>(null);
    const [isSubmitted, setIsSubmitted] = useState(false);
    const [isPending, startTransition] = useTransition();

    const form = useForm<ResetPasswordFormValues>({
        resolver: zodResolver(resetPasswordFormSchema),
        defaultValues,
    });

    const handleSubmit = form.handleSubmit((values) => {
        setError(null);

        startTransition(async () => {
            const result = await copy.submit({
                uid,
                token,
                ...values,
            });

            if (!result.success) {
                setError(result.message ?? copy.failure);
                return;
            }

            setIsSubmitted(true);
        });
    });

    if (isSubmitted) {
        return (
            <AuthResult
                icon={CheckCircle2}
                title={copy.successTitle}
                description={copy.successDescription}
            >
                <Button asChild className="w-full">
                    <Link href={authRoutes.login.format()}>
                        Przejdź do logowania
                    </Link>
                </Button>
            </AuthResult>
        );
    }

    const failure = rejection ?? error;

    return (
        <>
            <div className="space-y-2">
                <Heading level={1}>{copy.heading}</Heading>
                {!rejection && (
                    <p className="text-muted-foreground">{copy.intro}</p>
                )}
            </div>

            {failure && (
                <div className="space-y-3">
                    <ErrorBox>{failure}</ErrorBox>

                    {/* A rejected link cannot be salvaged by retyping the
                        password, so the screen offers the only move that gets
                        the reader anywhere: ask for a fresh one. */}
                    <Button variant="outline" asChild className="w-full">
                        <Link href={copy.recoveryHref}>
                            {copy.recoveryLabel}
                        </Link>
                    </Button>
                </div>
            )}

            {!rejection && (
                <Form {...form}>
                    <form
                        method="post"
                        onSubmit={handleSubmit}
                        className="space-y-4"
                        aria-label="Formularz ustawienia nowego hasła"
                        noValidate
                    >
                        <InputFormField
                            control={form.control}
                            name="newPassword"
                            label="Nowe hasło"
                            placeholder="Nowe hasło"
                            autoComplete="new-password"
                            inputComponent={PasswordInput}
                            disabled={isPending}
                        />

                        <InputFormField
                            control={form.control}
                            name="confirmPassword"
                            label="Powtórz nowe hasło"
                            placeholder="Powtórz nowe hasło"
                            autoComplete="new-password"
                            inputComponent={PasswordInput}
                            disabled={isPending}
                        />

                        <Button
                            type="submit"
                            className="w-full"
                            icon={LockKeyhole}
                            iconClassName="size-5"
                            loading={isPending}
                        >
                            {isPending ? 'Zapisywanie...' : copy.button}
                        </Button>
                    </form>
                </Form>
            )}
        </>
    );
};
