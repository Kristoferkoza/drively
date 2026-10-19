'use client';

import { Mail, RefreshCcw } from 'lucide-react';

import { Footer } from '@/components/Footer';
import { Heading } from '@/components/Heading';
import { LogoLink } from '@/components/LogoLink';
import { Button } from '@/components/ui/button';

import { BRAND_EMAIL, BRAND_NAME } from '@/lib/brand';

const ErrorPage = ({
    error,
    reset,
}: {
    error: Error & { digest?: string };
    reset: () => void;
}) => {
    const digest = error?.digest;

    const supportEmail = BRAND_EMAIL;

    const subject = encodeURIComponent(`${BRAND_NAME}: nieoczekiwany błąd`);
    const body = encodeURIComponent(
        `Cześć,\n\nw aplikacji ${BRAND_NAME} wystąpił nieoczekiwany błąd.${
            digest ? `\n\nNumer błędu: ${digest}` : ''
        }\n\nLink/strona, na której wystąpił błąd:\n- ...\n\nKroki, które do niego doprowadziły:\n1) ...\n2) ...\n3) ...\n\nUrządzenie/przeglądarka (opcjonalnie):\n- ...\n\nDzięki!`,
    );

    return (
        <div className="bg-background flex min-h-dvh w-full flex-col items-center overflow-hidden pt-8 md:pt-16">
            <header className="flex justify-center">
                <LogoLink />
            </header>

            <main
                id="main-content"
                tabIndex={-1}
                className="flex flex-1 flex-col items-center justify-center gap-4 px-4 text-center"
                role="alert"
            >
                <div className="flex size-20 items-center justify-center rounded-lg bg-red-600/10">
                    <span className="text-danger-text text-3xl font-bold">
                        !
                    </span>
                </div>

                <Heading level={1}>
                    Coś poszło nie tak po naszej stronie
                </Heading>

                <p className="text-muted-foreground max-w-prose text-sm text-balance">
                    Spróbuj odświeżyć stronę. Jeśli to nie pomoże, napisz do nas
                    maila. W wiadomości opisz, na jakiej stronie wystąpił błąd
                    oraz jakie kroki do niego doprowadziły. Jeśli widzisz{' '}
                    <b>numer błędu</b>, wklej go do wiadomości. Ułatwi nam to
                    znalezienie przyczyny.
                </p>

                {error.digest && (
                    <p className="text-accent-foreground text-xs">
                        Numer błędu:{' '}
                        <code className="font-bold">{error.digest}</code>
                    </p>
                )}

                <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
                    <Button
                        type="button"
                        icon={RefreshCcw}
                        iconPosition="end"
                        iconClassName="size-5 shrink-0"
                        onClick={reset}
                    >
                        Odśwież stronę
                    </Button>

                    <Button
                        asChild
                        variant="outline"
                        icon={Mail}
                        iconPosition="end"
                        iconClassName="size-5 shrink-0"
                    >
                        <a
                            href={`mailto:${supportEmail}?subject=${subject}&body=${body}`}
                        >
                            Napisz maila
                        </a>
                    </Button>
                </div>
            </main>

            <Footer />
        </div>
    );
};

export default ErrorPage;
