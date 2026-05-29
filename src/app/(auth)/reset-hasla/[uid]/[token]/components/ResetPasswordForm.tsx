'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';

import { CheckCircle2, LockKeyhole } from 'lucide-react';

import { PasswordInput } from '@/components/inputs/PasswordInput';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';

import { resetPassword } from '../../../lib/actions';

interface ResetPasswordFormProps {
    uid: string;
    token: string;
}

export const ResetPasswordForm = ({ uid, token }: ResetPasswordFormProps) => {
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [isSubmitted, setIsSubmitted] = useState(false);
    const [isPending, startTransition] = useTransition();

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);

        startTransition(async () => {
            const result = await resetPassword({
                uid,
                token,
                newPassword,
                confirmPassword,
            });

            if (!result.success) {
                setError(result.message ?? 'Nie udało się ustawić nowego hasła.');
                return;
            }

            setIsSubmitted(true);
        });
    };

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
                    Hasło zostało zmienione
                </h1>
                <p className="text-muted-foreground mb-6">
                    Możesz teraz zalogować się przy użyciu nowego hasła.
                </p>
                <Button asChild className="w-full">
                    <Link href="/logowanie">Przejdź do logowania</Link>
                </Button>
            </div>
        );
    }

    return (
        <>
            <div className="space-y-2">
                <h1 className="text-foreground text-3xl font-bold">
                    Ustaw nowe hasło
                </h1>
                <p className="text-muted-foreground">
                    Wpisz nowe hasło do swojego konta. Hasło musi mieć co
                    najmniej 10 znaków.
                </p>
            </div>

            {error && (
                <div className="bg-destructive/10 border-destructive/20 text-destructive rounded-xl border p-4 text-sm">
                    {error}
                </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                    <Label htmlFor="newPassword" className="text-sm">
                        Nowe hasło
                    </Label>
                    <PasswordInput
                        id="newPassword"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="Nowe hasło"
                        disabled={isPending}
                        required
                    />
                </div>

                <div className="space-y-2">
                    <Label htmlFor="confirmPassword" className="text-sm">
                        Powtórz nowe hasło
                    </Label>
                    <PasswordInput
                        id="confirmPassword"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Powtórz nowe hasło"
                        disabled={isPending}
                        required
                    />
                </div>

                <Button
                    type="submit"
                    className="w-full"
                    disabled={
                        isPending ||
                        newPassword.length < 10 ||
                        confirmPassword.length < 10
                    }
                >
                    {isPending ? (
                        <>
                            <Spinner />
                            Zapisywanie...
                        </>
                    ) : (
                        <>
                            <LockKeyhole className="size-5 shrink-0" aria-hidden="true" />
                            Zmień hasło
                        </>
                    )}
                </Button>
            </form>
        </>
    );
};
