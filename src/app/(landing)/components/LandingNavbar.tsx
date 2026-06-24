import Link from 'next/link';

import { LogoLink } from '@/components/LogoLink';
import { Button } from '@/components/ui/button';

import { cn } from '@/lib/cn';

interface NavItemProps {
    href: string;
    text: string;
}

const navItems: NavItemProps[] = [
    { href: '#jak-to-dziala', text: 'Jak to działa' },
    { href: '#funkcje', text: 'Funkcje' },
    { href: '#faq', text: 'FAQ' },
];

const NavItem = ({ href, text }: NavItemProps) => (
    <li>
        <a
            href={href}
            className={cn(
                'rounded-sm text-sm text-gray-600 transition-colors hover:text-gray-950',
                'dark:text-gray-400 dark:hover:text-gray-100',
                'focus-ring',
            )}
        >
            {text}
        </a>
    </li>
);

export const LandingNavbar = () => (
    <header className="border-border bg-background/95 fixed top-0 right-0 left-0 z-50 border-b backdrop-blur-sm dark:bg-gray-950/95">
        <div className="flex h-16 items-center justify-between gap-4 px-4 sm:px-10 lg:px-16">
            <LogoLink />

            <nav
                className="hidden md:block"
                aria-label="Nawigacja landing page"
            >
                <ul className="flex items-center gap-4 lg:gap-8">
                    {navItems.map(({ href, text }) => (
                        <NavItem key={href} href={href} text={text} />
                    ))}
                </ul>
            </nav>

            <div className="flex items-center gap-2">
                <Button asChild variant="outline" size="xs">
                    <Link href="/logowanie">
                        <span className="sm:hidden">Logowanie</span>
                        <span className="hidden sm:inline">Zaloguj się</span>
                    </Link>
                </Button>

                <Button asChild size="xs">
                    <Link href="/rejestracja">
                        <span className="sm:hidden">Rejestracja</span>
                        <span className="hidden sm:inline">
                            Zarejestruj się za darmo
                        </span>
                    </Link>
                </Button>
            </div>
        </div>
    </header>
);
