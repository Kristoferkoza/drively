'use client';

import { Mail, RefreshCcw } from 'lucide-react';

import { LogoLink } from '@/components/LogoLink';
import { Button } from '@/components/ui/button';

export default function ErrorPage({
    error,
    reset,
}: {
    error: Error & { digest?: string };
    reset: () => void;
}) {
    const digest = error?.digest;

    // TODO: podmień na docelowy mail supportu
    const supportEmail = 'support@drively.pl';

    const subject = encodeURIComponent('Drively — nieoczekiwany błąd');
    const body = encodeURIComponent(
        `Cześć,\n\nw aplikacji Drively wystąpił nieoczekiwany błąd.` +
            (digest ? `\n\nDigest błędu: ${digest}` : '') +
            `\n\nLink/strona, na której wystąpił błąd:\n- ...` +
            `\n\nKroki, które do niego doprowadziły:\n1) ...\n2) ...\n3) ...` +
            `\n\nUrządzenie/przeglądarka (opcjonalnie):\n- ...\n\nDzięki!`,
    );

    return (
        <div className="bg-background flex min-h-dvh w-full flex-col items-center overflow-hidden pt-8 md:pt-16">
            <header className="flex justify-center">
                <LogoLink />
            </header>

            <main
                className="flex flex-1 flex-col items-center justify-center gap-4 px-4 text-center"
                role="alert"
            >
                <div className="flex size-20 items-center justify-center rounded-2xl bg-red-100">
                    <span className="text-3xl font-bold text-red-600">!</span>
                </div>

                <h1 className="text-2xl font-bold">
                    Ups, wystąpił nieoczekiwany błąd
                </h1>

                <p className="max-w-prose text-sm text-balance text-gray-600">
                    Spróbuj odświeżyć stronę. Jeśli to nie pomoże, napisz do nas
                    maila. W wiadomości opisz, na jakiej stronie wystąpił błąd
                    oraz jakie kroki do niego doprowadziły. Jeśli widzisz{' '}
                    <b>numer błędu</b>, koniecznie go wklej — ułatwi to
                    diagnozę.
                </p>

                {error.digest && (
                    <p className="text-accent-foreground text-xs">
                        Identyfikator błędu:{' '}
                        <code className="font-bold">{error.digest}</code>
                    </p>
                )}

                <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
                    <Button type="button" onClick={reset}>
                        Odśwież stronę
                        <RefreshCcw
                            className="size-5 shrink-0"
                            aria-hidden="true"
                        />
                    </Button>

                    <Button asChild variant="outline">
                        <a
                            href={`mailto:${supportEmail}?subject=${subject}&body=${body}`}
                        >
                            Napisz maila
                            <Mail
                                className="size-5 shrink-0"
                                aria-hidden="true"
                            />
                        </a>
                    </Button>
                </div>
            </main>

            {/* Minimalny footer (żeby nie komplikować) */}
            <footer className="pt-8 pb-6 text-xs text-gray-500">
                Drively • W razie problemów skontaktuj się ze swoją szkołą jazdy
            </footer>
        </div>
    );
}
