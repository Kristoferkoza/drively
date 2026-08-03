import Link from 'next/link';

import { BRAND_NAME } from '@/lib/brand';
import { cn } from '@/lib/cn';

interface DrivelyLogoProps {
    size?: number;
    className?: string;
}

/**
 * Brand mark - a steering wheel in the blue road-sign square. The wheel is the
 * Drively symbol; the same wheel forms the "o" in the full wordmark.
 */
export const DrivelyLogo = ({ size = 36, className }: DrivelyLogoProps) => (
    <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className={className}
    >
        <rect width="64" height="64" rx="16" fill="#0E6CCA" />
        {/* Steering wheel - rim, hub and three spokes */}
        <circle
            cx="32"
            cy="32"
            r="18"
            fill="none"
            stroke="white"
            strokeWidth="5.5"
        />
        <circle cx="32" cy="32" r="5.6" fill="white" />
        <rect
            x="19.5"
            y="29.2"
            width="8.1"
            height="5.6"
            rx="2.8"
            fill="white"
        />
        <rect
            x="36.4"
            y="29.2"
            width="8.1"
            height="5.6"
            rx="2.8"
            fill="white"
        />
        <rect
            x="29.2"
            y="36.4"
            width="5.6"
            height="8.1"
            rx="2.8"
            fill="white"
        />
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
            'focus-visible:focus-ring flex items-center gap-2.5 rounded-md sm:gap-3',
            className,
        )}
    >
        <DrivelyLogo size={34} />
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
