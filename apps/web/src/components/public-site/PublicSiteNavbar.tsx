import Link from 'next/link';

import { LogoLink } from '@/components/LogoLink';
import { ThemeToggle } from '@/components/theme/ThemeToggle';
import { Button } from '@/components/ui/button';

import { cn } from '@/lib/cn';
import { publicRoutes } from '@/lib/routes';

import { PublicSiteAuthActions } from './PublicSiteAuthActions';
import { PublicSiteMobileNav } from './PublicSiteMobileNav';
import { PublicSiteNavItems } from './PublicSiteNavItems';
import type { PublicSiteNavItem } from './navigation';

type PublicSiteNavbarVariant = 'landing' | 'public' | 'legal';

export interface PublicSiteNavbarProps {
    items?: PublicSiteNavItem[];
    variant?: PublicSiteNavbarVariant;
    navLabel?: string;
    showThemeToggle?: boolean;
    showAuthActions?: boolean;
    showHomeAction?: boolean;
}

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
        {/* The padding used to grow to 64px at the same width where the nav
            appeared, taking space away exactly when there was most to fit. It
            now waits for xl, where there is room to spare. */}
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-3 sm:gap-4 sm:px-10 xl:px-16">
            <LogoLink />

            {items.length > 0 && (
                // Shown from `menu` (1140px), the measured width at which the four
                // long labels stand in one row beside the logo and the CTAs. Legal
                // passes no items, so neither block renders for it.
                <PublicSiteNavItems items={items} navLabel={navLabel} />
            )}

            <div className="flex shrink-0 items-center gap-1 sm:gap-2">
                {items.length > 0 && (
                    <PublicSiteMobileNav items={items} navLabel={navLabel} />
                )}

                {showThemeToggle && (
                    <ThemeToggle
                        compact
                        className={
                            // Only from sm: the compact toggle is already 44 px,
                            // and this override took it back under a thumb.
                            variant === 'landing' || variant === 'public'
                                ? 'sm:size-9'
                                : undefined
                        }
                    />
                )}

                {showHomeAction && (
                    <Button asChild variant="ghost" size="xs">
                        <Link href={publicRoutes.home.format()}>
                            Strona główna
                        </Link>
                    </Button>
                )}

                {showAuthActions && (
                    <PublicSiteAuthActions
                        size={
                            variant === 'landing' || variant === 'public'
                                ? 'sm'
                                : 'default'
                        }
                        variant={variant}
                    />
                )}
            </div>
        </div>
    </header>
);
