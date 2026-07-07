import Link from 'next/link';

import { LogoLink } from '@/components/LogoLink';
import { ThemeToggle } from '@/components/theme/ThemeToggle';
import { Button } from '@/components/ui/button';

import { cn } from '@/lib/cn';

import type { PublicSiteNavItem } from './navigation';
import { PublicSiteLink } from './PublicSiteLink';
import { PublicSiteMobileNav } from './PublicSiteMobileNav';

type PublicSiteNavbarVariant = 'landing' | 'public' | 'legal';

interface PublicSiteNavbarProps {
    items?: PublicSiteNavItem[];
    variant?: PublicSiteNavbarVariant;
    navLabel?: string;
    showThemeToggle?: boolean;
    authActionSize?: 'xs' | 'default';
    showAuthActions?: boolean;
    showHomeAction?: boolean;
}

const headerClassByVariant: Record<PublicSiteNavbarVariant, string> = {
    landing:
        'border-border/70 bg-background/80 fixed top-0 right-0 left-0 z-50 border-b backdrop-blur-md',
    public: 'border-border bg-background/95 sticky top-0 z-40 border-b backdrop-blur',
    legal: 'border-border/70 bg-background/85 shrink-0 border-b backdrop-blur-md',
};

const containerClassByVariant: Record<PublicSiteNavbarVariant, string> = {
    landing:
        'mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-10 lg:px-16',
    public:
        'mx-auto grid h-16 w-full max-w-7xl grid-cols-[auto_1fr_auto] items-center gap-4 px-4 sm:px-10 lg:px-16',
    legal:
        'mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-8 lg:px-10',
};

const desktopNavClassByVariant: Record<PublicSiteNavbarVariant, string> = {
    landing: 'hidden md:block',
    public: 'hidden justify-self-center md:block',
    legal: 'hidden md:block',
};

const actionClassByVariant: Record<PublicSiteNavbarVariant, string> = {
    landing: 'flex items-center gap-1 sm:gap-2',
    public: 'flex items-center gap-2 justify-self-end',
    legal: 'flex items-center gap-1 sm:gap-2',
};

const NavItem = ({ href, label }: PublicSiteNavItem) => (
    <li>
        <PublicSiteLink
            href={href}
            className={cn(
                'group focus-ring relative rounded-sm px-1 py-1 text-sm transition-colors',
                'text-muted-foreground hover:text-foreground',
            )}
        >
            {label}
            <span
                aria-hidden="true"
                className="absolute inset-x-1 -bottom-0.5 h-px origin-left scale-x-0 bg-blue-600 transition-transform duration-200 ease-out group-hover:scale-x-100"
            />
        </PublicSiteLink>
    </li>
);

const AuthActions = ({ size }: { size: 'xs' | 'default' }) => (
    <>
        <Button asChild variant="ghost" size={size === 'xs' ? 'xs' : undefined}>
            <Link href="/logowanie">
                <span className="sm:hidden">Logowanie</span>
                <span className="hidden sm:inline">Zaloguj się</span>
            </Link>
        </Button>

        <Button asChild size={size === 'xs' ? 'xs' : undefined}>
            <Link href="/rejestracja">
                <span className="sm:hidden">Załóż konto</span>
                <span className="hidden sm:inline">
                    {size === 'xs' ? 'Załóż darmowe konto' : 'Załóż konto'}
                </span>
            </Link>
        </Button>
    </>
);

export const PublicSiteNavbar = ({
    items = [],
    variant = 'public',
    navLabel = 'Nawigacja publiczna',
    showThemeToggle = false,
    authActionSize = variant === 'landing' ? 'xs' : 'default',
    showAuthActions = true,
    showHomeAction = false,
}: PublicSiteNavbarProps) => (
    <header className={headerClassByVariant[variant]}>
        <div className={containerClassByVariant[variant]}>
            <LogoLink />

            {items.length > 0 ? (
                <nav
                    className={desktopNavClassByVariant[variant]}
                    aria-label={navLabel}
                >
                    <ul className="flex items-center gap-7 lg:gap-9">
                        {items.map((item) => (
                            <NavItem key={item.href} {...item} />
                        ))}
                    </ul>
                </nav>
            ) : null}

            <div className={actionClassByVariant[variant]}>
                {showThemeToggle ? <ThemeToggle compact /> : null}

                {showHomeAction ? (
                    <Button asChild variant="ghost" size="xs">
                        <Link href="/">Strona główna</Link>
                    </Button>
                ) : null}

                {showAuthActions ? <AuthActions size={authActionSize} /> : null}

                <PublicSiteMobileNav items={items} />
            </div>
        </div>
    </header>
);
