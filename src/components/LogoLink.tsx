import Link from 'next/link';

import { BRAND_NAME } from '@/lib/brand';
import { cn } from '@/lib/cn';

interface TraksaLogoProps {
    size?: number;
    className?: string;
}

/**
 * Brand mark — the Polish learner plate ("tablica L"): blue road-sign square
 * with a white "L". The forward chevron turns the bare letter into a composed
 * mark that reads as motion/progress toward passing the exam.
 */
export const TraksaLogo = ({ size = 36, className }: TraksaLogoProps) => (
    <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className={className}
    >
        <rect width="40" height="40" rx="11" fill="#0E6CCA" />
        {/* L-plate — bold "L"; the foot runs forward like a road */}
        <rect x="13.5" y="9" width="5.5" height="22" rx="2" fill="white" />
        <rect x="13.5" y="25.5" width="15.5" height="5.5" rx="2" fill="white" />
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
            'focus-ring flex items-center gap-2.5 rounded-md sm:gap-3',
            className,
        )}
    >
        <TraksaLogo size={34} />
        <span
            className={cn(
                'font-archivo text-xl font-bold tracking-tight sm:text-2xl',
                dark ? 'text-white' : 'text-foreground',
            )}
        >
            {BRAND_NAME}
        </span>
    </Link>
);
