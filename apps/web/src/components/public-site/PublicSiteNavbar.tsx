import Link from 'next/link';

import { LogoLink } from '@/components/LogoLink';
import { ThemeToggle } from '@/components/theme/ThemeToggle';
import { Button } from '@/components/ui/button';

import { cn } from '@/lib/cn';

import { PublicSiteLink } from './PublicSiteLink';
import type { PublicSiteNavItem } from './navigation';

type PublicSiteNavbarVariant = 'landing' | 'public' | 'legal';

interface PublicSiteNavbarProps {
    items?: PublicSiteNavItem[];
    variant?: PublicSiteNavbarVariant;
    navLabel?: string;
    showThemeToggle?: boolean;
    showAuthActions?: boolean;
    showHomeAction?: boolean;
}

const NavItem = ({ href, label }: PublicSiteNavItem) => (
    <li>
        <PublicSiteLink
            href={href}
            className={cn(
                'group focus-visible:focus-ring relative rounded-md px-1 py-1 text-sm transition-colors',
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
    size: 'xs' | 'sm' | 'default';
    variant: PublicSiteNavbarVariant;
}) => {
    const buttonSize = size === 'default' ? undefined : size;

    return (
        <>
            <Button
                asChild
                variant="ghost"
                size={buttonSize}
                className="hidden whitespace-nowrap sm:inline-flex"
            >
                <Link href="/logowanie">
                    <span className="sm:hidden">Logowanie</span>
                    <span className="hidden sm:inline">Zaloguj się</span>
                </Link>
            </Button>

            <Button asChild size={buttonSize} className="whitespace-nowrap">
                <Link href="/rejestracja">
                    {variant === 'landing' ? (
                        <>
                            {/* Full CTA only from xl. In the md/lg range landing
                                shows 4 navigation links, and the longer label
                                pushed the action group out of the viewport
                                (header overflow at ~768 px). */}
                            <span className="xl:hidden">Załóż konto</span>
                            <span className="hidden xl:inline">
                                Załóż darmowe konto
                            </span>
                        </>
                    ) : (
                        'Załóż konto'
                    )}
                </Link>
            </Button>
        </>
    );
};

const getHeaderPositionClassName = (variant: PublicSiteNavbarVariant) => {
    switch (variant) {
        case 'landing':
        case 'public':
            return 'sticky top-0 z-50';
        case 'legal':
            return 'shrink-0';
    }
};

export const PublicSiteNavbar = ({
    items = [],
    variant = 'public',
    navLabel = 'Nawigacja publiczna',
    showThemeToggle = variant === 'public',
    showAuthActions = true,
    showHomeAction = false,
}: PublicSiteNavbarProps) => (
    <header
        className={cn(
            'border-border/70 bg-background/85 border-b backdrop-blur-md',
            getHeaderPositionClassName(variant),
        )}
    >
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-3 sm:gap-4 sm:px-10 lg:px-16">
            <LogoLink />

            {items.length > 0 ? (
                <nav
                    className={cn(
                        'hidden',
                        // Landing has 4 links + CTA; the nav appears only from
                        // lg, otherwise the action group overflows the viewport
                        // at ~768 px. public/legal variants (fewer links) - md.
                        variant === 'landing' ? 'lg:block' : 'md:block',
                    )}
                    aria-label={navLabel}
                >
                    <ul className="flex items-center gap-7 lg:gap-9">
                        {items.map((item) => (
                            <NavItem key={item.href} {...item} />
                        ))}
                    </ul>
                </nav>
            ) : null}

            <div className="flex shrink-0 items-center gap-1 sm:gap-2">
                {showThemeToggle ? (
                    <ThemeToggle
                        compact
                        className={
                            variant === 'landing' || variant === 'public'
                                ? 'size-9'
                                : undefined
                        }
                    />
                ) : null}

                {showHomeAction ? (
                    <Button asChild variant="ghost" size="xs">
                        <Link href="/">Strona główna</Link>
                    </Button>
                ) : null}

                {showAuthActions ? (
                    <AuthActions
                        size={
                            variant === 'landing' || variant === 'public'
                                ? 'sm'
                                : 'default'
                        }
                        variant={variant}
                    />
                ) : null}
            </div>
        </div>
    </header>
);
