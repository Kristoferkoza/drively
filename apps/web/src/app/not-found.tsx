import type { Metadata } from 'next';
import Link from 'next/link';

import { Home } from 'lucide-react';

import { Footer } from '@/components/Footer';
import { Heading } from '@/components/Heading';
import { LogoLink } from '@/components/LogoLink';
import { Button } from '@/components/ui/button';

import { BRAND_NAME } from '@/lib/brand';
import { publicRoutes } from '@/lib/routes';

export const metadata: Metadata = {
    title: 'Nie znaleziono strony',
    description: `Nie znaleźliśmy tej strony. Wróć na stronę główną ${BRAND_NAME} i spróbuj ponownie.`,
    robots: {
        index: false,
        follow: false,
    },
};

const NotFound = () => {
    return (
        <div className="bg-background flex min-h-dvh w-full flex-col items-center overflow-hidden pt-8 md:pt-16">
            <header className="flex justify-center">
                <LogoLink />
            </header>

            <main
                id="main-content"
                tabIndex={-1}
                className="flex flex-1 flex-col items-center justify-center gap-4 px-4 text-center"
            >
                <div className="flex size-20 items-center justify-center rounded-lg bg-blue-600/10">
                    <span className="text-info-text text-3xl font-bold">?</span>
                </div>

                <Heading level={1}>Nie znaleziono strony</Heading>

                <p className="text-muted-foreground max-w-prose text-sm text-balance">
                    Wygląda na to, że ten adres jest nieprawidłowy albo strona
                    została przeniesiona. Wróć na stronę główną i spróbuj
                    ponownie.
                </p>

                <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
                    <Button
                        asChild
                        icon={Home}
                        iconPosition="end"
                        iconClassName="size-5 shrink-0"
                    >
                        <Link href={publicRoutes.home.format()}>
                            Strona główna
                        </Link>
                    </Button>
                </div>
            </main>

            <Footer />
        </div>
    );
};

export default NotFound;
