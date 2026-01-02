import Link from 'next/link';

import { Construction, Home } from 'lucide-react';

import { LogoLink } from '@/components/LogoLink';
import { Button } from '@/components/ui/button';

export function WorkInProgress({
    showHomeLink = true,
}: {
    showHomeLink?: boolean;
}) {
    return (
        <div className="bg-background flex min-h-dvh w-full flex-col items-center overflow-hidden pt-8 md:pt-16">
            <header className="flex justify-center">
                <LogoLink />
            </header>

            <main className="flex flex-1 flex-col items-center justify-center gap-4 px-4 text-center">
                <div className="flex size-20 items-center justify-center rounded-2xl bg-yellow-100">
                    <Construction
                        className="size-8 shrink-0 text-gray-900"
                        aria-hidden="true"
                    />
                </div>

                <h1 className="text-2xl font-bold">Ta strona jest w budowie</h1>

                <p className="max-w-prose text-sm text-balance text-gray-600">
                    Pracujemy nad tym widokiem. Wkrótce będzie dostępny.
                </p>

                {showHomeLink && (
                    <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
                        <Button asChild>
                            <Link href="/">
                                Strona główna
                                <Home
                                    className="size-5 shrink-0"
                                    aria-hidden="true"
                                />
                            </Link>
                        </Button>
                    </div>
                )}
            </main>

            <footer className="pt-8 pb-6 text-xs text-gray-500">
                Drively • W razie problemów skontaktuj się ze swoją szkołą jazdy
            </footer>
        </div>
    );
}
