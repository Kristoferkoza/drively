import Link from 'next/link';

import { LogoLink } from '@/components/LogoLink';
import { Button } from '@/components/ui/button';

interface NavItemProps {
    href: string;
    text: string;
}

const navItems: NavItemProps[] = [
    { href: '#jak-to-dziala', text: 'Jak to działa' },
    { href: '#funkcje', text: 'Funkcje' },
    { href: '#faq', text: 'FAQ' },
];

const NavItem = ({ href, text }: { href: string; text: string }) => (
    <a
        href={href}
        className="text-muted-foreground hover:text-foreground text-sm transition-colors"
    >
        {text}
    </a>
);
export const LandingNavbar = () => {
    return (
        <header className="bg-card/95 border-border fixed top-0 right-0 left-0 z-50 border-b backdrop-blur-sm">
            <div className="flex h-16 items-center justify-between px-4 md:px-10 lg:px-16">
                <LogoLink />

                <nav className="hidden items-center gap-8 md:flex">
                    {navItems.map((item) => (
                        <NavItem
                            key={item.href}
                            href={item.href}
                            text={item.text}
                        />
                    ))}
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
