import Link from 'next/link';

import { LogoLink } from '@/components/LogoLink';
import { ThemeToggle } from '@/components/theme/ThemeToggle';
import { Button } from '@/components/ui/button';

import { cn } from '@/lib/cn';

import { LandingMobileNav } from './LandingMobileNav';

interface NavItemProps {
    href: string;
    text: string;
}

const navItems: NavItemProps[] = [
    { href: '#jak-to-dziala', text: 'Jak to działa' },
    { href: '#funkcje', text: 'Funkcje' },
    { href: '#dla-szkol', text: 'Dla szkół' },
    { href: '#faq', text: 'FAQ' },
];

const NavItem = ({ href, text }: NavItemProps) => (
    <li>
        <a
            href={href}
            className={cn(
                'group focus-ring relative rounded-sm px-1 py-1 text-sm transition-colors',
                'text-muted-foreground hover:text-foreground',
            )}
        >
            {text}
            <span
                aria-hidden="true"
                className="absolute inset-x-1 -bottom-0.5 h-px origin-left scale-x-0 bg-blue-600 transition-transform duration-200 ease-out group-hover:scale-x-100"
            />
        </a>
    </li>
);

export const LandingNavbar = () => (
    <header className="border-border/70 bg-background/80 fixed top-0 right-0 left-0 z-50 border-b backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-10 lg:px-16">
            <LogoLink />

            <nav
                className="hidden md:block"
                aria-label="Nawigacja landing page"
            >
                <ul className="flex items-center gap-7 lg:gap-9">
                    {navItems.map(({ href, text }) => (
                        <NavItem key={href} href={href} text={text} />
                    ))}
                </ul>
            </nav>

            <div className="flex items-center gap-1 sm:gap-2">
                <ThemeToggle compact />

                <Button asChild variant="ghost" size="xs">
                    <Link href="/logowanie">
                        <span className="sm:hidden">Logowanie</span>
                        <span className="hidden sm:inline">Zaloguj się</span>
                    </Link>
                </Button>

                <Button asChild size="xs">
                    <Link href="/rejestracja">
                        <span className="sm:hidden">Załóż konto</span>
                        <span className="hidden sm:inline">
                            Załóż darmowe konto
                        </span>
                    </Link>
                </Button>

                <LandingMobileNav items={navItems} />
            </div>
        </div>
    </header>
);
