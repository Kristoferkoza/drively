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
                'focus-ring',
            )}
        >
            {text}
        </a>
    </li>
);

export const LandingNavbar = () => {
    return (
        <header className="fixed top-0 right-0 left-0 z-50 border-b border-gray-200 bg-white backdrop-blur-sm">
            <div className="flex h-16 items-center justify-between px-4 md:px-10 lg:px-16">
                <LogoLink />

                <nav
                    className="hidden md:block"
                    aria-label="Nawigacja landing page"
                >
                    <ul className="flex items-center gap-8">
                        {navItems.map(({ href, text }) => (
                            <NavItem key={href} href={href} text={text} />
                        ))}
                    </ul>
                </nav>

                <div className="flex items-center gap-2">
                    <Button size="sm" asChild>
                        <Link href="/logowanie">Zaloguj się</Link>
                    </Button>
                    <Button size="sm" asChild>
                        <Link href="/rejestracja">
                            Zarejestruj się za darmo
                        </Link>
                    </Button>
                </div>
            </div>
        </header>
    );
};
