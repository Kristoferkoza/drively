import Link from 'next/link';

import { BRAND_NAME } from '@/lib/brand';
import { cn } from '@/lib/cn';

interface BrandLogoProps {
    size?: number;
    className?: string;
}

// The gear gate with the knob in first gear, white on the blue square of the L-plate.
export const BrandLogo = ({ size = 36, className }: BrandLogoProps) => (
    <svg
        width={size}
        height={size}
        viewBox="0 0 256 256"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className={className}
    >
        <rect width="256" height="256" rx="64" fill="#0E6CCA" />
        <g transform="translate(19.97 19.97) scale(0.844)" fill="white">
            <rect x="50" y="58" width="36" height="164" rx="18" />
            <rect x="118" y="58" width="36" height="164" rx="18" />
            <rect x="186" y="58" width="36" height="164" rx="18" />
            <rect x="68" y="122" width="136" height="36" />
            <circle cx="68" cy="68" r="34" />
        </g>
    </svg>
);

interface LogoLinkProps {
    href?: string;
    dark?: boolean;
    className?: string;
}

export const LogoLink = ({
    href = '/',
    dark = false,
    className,
}: LogoLinkProps) => (
    <Link
        href={href}
        className={cn(
            // The wordmark sets the height and stops seven pixels short of a
            // thumb, so the phone gets the floor and the desktop keeps the
            // navbar's own rhythm.
            'focus-visible:focus-ring flex items-center gap-2.5 rounded-md max-sm:min-h-11 sm:gap-3',
            className,
        )}
    >
        <BrandLogo size={34} />
        <span
            className={cn(
                'font-heading text-xl font-bold tracking-tight sm:text-2xl',
                dark ? 'text-white' : 'text-foreground',
            )}
        >
            {BRAND_NAME}
        </span>
    </Link>
);
