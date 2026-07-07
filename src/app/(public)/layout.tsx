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
                    <div className="mx-auto grid h-16 w-full max-w-7xl grid-cols-[auto_1fr_auto] items-center gap-4 px-4 sm:px-10 lg:px-16">
                        <LogoLink />

                        <nav
                            className="hidden justify-self-center md:block"
                            aria-label="Nawigacja publiczna"
                        >
                            <ul className="flex items-center gap-7 lg:gap-9">
                                <li>
                                    <Link
                                        href="/egzamin-teoretyczny"
                                        className="focus-ring text-muted-foreground hover:text-foreground rounded-sm text-sm transition-colors"
                                    >
                                        Egzamin teoretyczny
                                    </Link>
                                </li>
                                <li>
                                    <Link
                                        href="/szkoly-jazdy"
                                        className="focus-ring text-muted-foreground hover:text-foreground rounded-sm text-sm transition-colors"
                                    >
                                        Znajdź szkołę
                                    </Link>
                                </li>
                            </ul>
                        </nav>

                        <nav
                            className="flex items-center gap-2 justify-self-end"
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
