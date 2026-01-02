import Link from 'next/link';

import { Home } from 'lucide-react';

import { LogoLink } from '@/components/LogoLink';
import { Button } from '@/components/ui/button';

export default function NotFound() {
    return (
        <div className="bg-background flex min-h-dvh w-full flex-col items-center overflow-hidden pt-8 md:pt-16">
            <header className="flex justify-center">
                <LogoLink />
            </header>

            <main className="flex flex-1 flex-col items-center justify-center gap-4 px-4 text-center">
                <div className="flex size-20 items-center justify-center rounded-2xl bg-blue-600/10">
                    <span className="text-3xl font-bold text-blue-600">?</span>
                </div>

                <h1 className="text-2xl font-bold">Nie znaleziono strony</h1>

                <p className="max-w-prose text-sm text-balance text-gray-600">
                    Wygląda na to, że ten adres jest nieprawidłowy albo strona
                    została przeniesiona. Wróć na stronę główną i spróbuj
                    ponownie.
                </p>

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
            </main>

            <footer className="pt-8 pb-6 text-xs text-gray-500">
                Drively • W razie problemów skontaktuj się ze swoją szkołą jazdy
            </footer>
        </div>
    );
}
