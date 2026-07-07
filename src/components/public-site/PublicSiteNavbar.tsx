import Link from 'next/link';

import { LogoLink } from '@/components/LogoLink';
import { ThemeToggle } from '@/components/theme/ThemeToggle';
import { Button } from '@/components/ui/button';

import { cn } from '@/lib/cn';

import type { PublicSiteNavItem } from './navigation';
import { PublicSiteLink } from './PublicSiteLink';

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

const getHeaderClassName = (variant: PublicSiteNavbarVariant) => {
    switch (variant) {
        case 'landing':
            return 'border-border/70 bg-background/80 fixed top-0 right-0 left-0 z-50 border-b backdrop-blur-md';
        case 'public':
            return 'border-border/70 bg-background/85 sticky top-0 z-40 border-b backdrop-blur-md';
        case 'legal':
            return 'border-border/70 bg-background/85 shrink-0 border-b backdrop-blur-md';
    }
};

const getContainerClassName = (variant: PublicSiteNavbarVariant) => {
    switch (variant) {
        case 'landing':
            return 'mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-10 lg:px-16';
        case 'public':
            return 'mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:gap-4 sm:px-10 lg:px-16';
        case 'legal':
            return 'mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-8 lg:px-10';
    }
};

const getDesktopNavClassName = (variant: PublicSiteNavbarVariant) => {
    switch (variant) {
        case 'landing':
        case 'public':
        case 'legal':
            return 'hidden md:block';
    }
};

const getActionClassName = (variant: PublicSiteNavbarVariant) => {
    switch (variant) {
        case 'landing':
        case 'legal':
            return 'flex items-center gap-1 sm:gap-2';
        case 'public':
            return 'flex shrink-0 items-center gap-1 sm:gap-2';
    }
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

const AuthActions = ({
    size,
    variant,
}: {
    size: 'xs' | 'default';
    variant: PublicSiteNavbarVariant;
}) => {
    const publicCompactButtonClass =
        variant === 'public'
            ? 'h-9 px-2.5 text-xs sm:px-4 sm:text-sm'
            : undefined;

    return (
        <>
            <Button
                asChild
                variant="ghost"
                size={size === 'xs' ? 'xs' : undefined}
                className={publicCompactButtonClass}
            >
                <Link href="/logowanie">
                    <span className="sm:hidden">Logowanie</span>
                    <span className="hidden sm:inline">Zaloguj się</span>
                </Link>
            </Button>

            <Button
                asChild
                size={size === 'xs' ? 'xs' : undefined}
                className={publicCompactButtonClass}
            >
                <Link href="/rejestracja">
                    <span className="sm:hidden">Załóż konto</span>
                    <span className="hidden sm:inline">
                        {variant === 'landing'
                            ? 'Załóż darmowe konto'
                            : 'Załóż konto'}
                    </span>
                </Link>
            </Button>
        </>
    );
};

export const PublicSiteNavbar = ({
    items = [],
    variant = 'public',
    navLabel = 'Nawigacja publiczna',
    showThemeToggle = variant === 'public',
    authActionSize =
        variant === 'landing' || variant === 'public' ? 'xs' : 'default',
    showAuthActions = true,
    showHomeAction = false,
}: PublicSiteNavbarProps) => (
    <header className={getHeaderClassName(variant)}>
        <div className={getContainerClassName(variant)}>
            <LogoLink />

            {items.length > 0 ? (
                <nav
                    className={getDesktopNavClassName(variant)}
                    aria-label={navLabel}
                >
                    <ul className="flex items-center gap-7 lg:gap-9">
                        {items.map((item) => (
                            <NavItem key={item.href} {...item} />
                        ))}
                    </ul>
                </nav>
            ) : null}

            <div className={getActionClassName(variant)}>
                {showThemeToggle ? (
                    <ThemeToggle
                        compact
                        className={variant === 'public' ? 'size-9' : undefined}
                    />
                ) : null}

                {showHomeAction ? (
                    <Button asChild variant="ghost" size="xs">
                        <Link href="/">Strona główna</Link>
                    </Button>
                ) : null}

                {showAuthActions ? (
                    <AuthActions size={authActionSize} variant={variant} />
                ) : null}
            </div>
        </div>
    </header>
);
