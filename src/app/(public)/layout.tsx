import Link from 'next/link';

import { LogoLink } from '@/components/LogoLink';
import { Button } from '@/components/ui/button';

import { LandingFooter } from '@/app/(landing)/components/LandingFooter';

export default function PublicLayout({
    children,
}: Readonly<{ children: React.ReactNode }>) {
    return (
        // body ma overflow-hidden (globals.css) - tak jak dashboard/landing
        // strona musi miec wlasny wewnetrzny scroller, inaczej tresc powyzej
        // viewportu jest ucinana bez mozliwosci przewiniecia.
        <div className="bg-background flex h-screen flex-col">
            <div className="flex flex-1 flex-col overflow-x-hidden overflow-y-auto">
                <header className="border-border bg-background/95 sticky top-0 z-40 border-b backdrop-blur">
                    <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-10 lg:px-16">
                        <div className="flex items-center gap-6">
                            <LogoLink />
                            <nav
                                className="hidden items-center gap-5 md:flex"
                                aria-label="Nawigacja publiczna"
                            >
                                <Link
                                    href="/egzamin-teoretyczny"
                                    className="focus-ring text-muted-foreground hover:text-foreground rounded-sm text-sm transition-colors"
                                >
                                    Egzamin teoretyczny
                                </Link>
                                <Link
                                    href="/szkoly-jazdy"
                                    className="focus-ring text-muted-foreground hover:text-foreground rounded-sm text-sm transition-colors"
                                >
                                    Znajdź szkołę
                                </Link>
                            </nav>
                        </div>
                        <nav
                            className="flex items-center gap-2"
                            aria-label="Logowanie i rejestracja"
                        >
                            <Button asChild variant="ghost">
                                <Link href="/logowanie">Zaloguj się</Link>
                            </Button>
                            <Button asChild>
                                <Link href="/rejestracja">Załóż konto</Link>
                            </Button>
                        </nav>
                    </div>
                </header>
                <main className="mx-auto w-full max-w-7xl grow px-4 py-8 sm:px-10 lg:px-16">
                    {children}
                </main>
                <LandingFooter />
            </div>
        </div>
    );
}
