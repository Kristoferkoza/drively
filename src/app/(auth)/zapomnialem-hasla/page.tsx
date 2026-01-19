'use client';

import { useState } from 'react';
import Link from 'next/link';

import { ArrowLeft, CheckCircle2, Mail, Repeat2 } from 'lucide-react';

import { LogoLink } from '@/components/LogoLink';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';

export default function ForgotPasswordPage() {
    const [email, setEmail] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [isSubmitted, setIsSubmitted] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        setIsLoading(true);

        // Simulate API call
        await new Promise((resolve) => setTimeout(resolve, 1500));

        // TODO: Implement actual password reset logic
        console.log('Reset password for:', email);
        setIsLoading(false);
        setIsSubmitted(true);
    };
    return (
        <div className="flex flex-1 flex-col justify-center px-6 py-12 lg:px-12 xl:px-20">
            <div className="mx-auto w-full max-w-md space-y-8">
                <div className="flex w-full items-center justify-between">
                    <LogoLink />

                    <Button variant="link" asChild>
                        <Link href="logowanie">
                            <ArrowLeft
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                            Powrót do logowania
                        </Link>
                    </Button>
                </div>

                {!isSubmitted ? (
                    <>
                        <div className="space-y-2">
                            <h1 className="text-foreground text-3xl font-bold">
                                Resetuj hasło
                            </h1>
                            <p className="text-muted-foreground">
                                Podaj adres email powiązany z Twoim kontem, a
                                wyślemy Ci link do zresetowania hasła
                            </p>
                        </div>

                        {error && (
                            <div className="bg-destructive/10 border-destructive/20 text-destructive rounded-xl border p-4 text-sm">
                                {error}
                            </div>
                        )}

                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div className="space-y-2">
                                <Label htmlFor="email" className="text-sm">
                                    Adres email
                                </Label>
                                <Input
                                    id="email"
                                    type="email"
                                    placeholder="jan@example.com"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    required
                                    disabled={isLoading}
                                />
                            </div>

                            <Button
                                type="submit"
                                className="w-full"
                                disabled={isLoading || !email}
                            >
                                {isLoading ? (
                                    <>
                                        <Spinner />
                                        Wysyłanie...
                                    </>
                                ) : (
                                    <>
                                        <Mail
                                            className="size-5"
                                            aria-hidden="true"
                                        />
                                        Wyślij link resetujący
                                    </>
                                )}
                            </Button>
                        </form>

                        <p className="text-muted-foreground text-center text-sm">
                            Pamiętasz hasło?{' '}
                            <Link
                                href="/logowanie"
                                className="text-primary hover:text-primary/80 font-bold transition-colors"
                            >
                                Zaloguj się
                            </Link>
                        </p>
                    </>
                ) : (
                    <div className="text-center">
                        <div className="bg-primary/10 mx-auto mb-6 flex size-16 items-center justify-center rounded-full">
                            <CheckCircle2
                                className="text-primary size-8"
                                aria-hidden="true"
                            />
                        </div>
                        <h2 className="text-foreground mb-3 text-2xl font-bold">
                            Sprawdź swoją skrzynkę
                        </h2>
                        <p className="text-muted-foreground mb-6">
                            Wysłaliśmy link do resetowania hasła na adres{' '}
                            <span className="text-foreground font-bold">
                                {email}
                            </span>
                        </p>
                        <div className="bg-secondary/50 mb-6 rounded-xl p-4 text-sm">
                            <p>
                                Nie otrzymałeś wiadomości? Sprawdź folder spam
                                lub spróbuj ponownie za kilka minut.
                            </p>
                        </div>
                        <Button
                            variant="outline"
                            onClick={() => setIsSubmitted(false)}
                        >
                            Wyślij ponownie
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
