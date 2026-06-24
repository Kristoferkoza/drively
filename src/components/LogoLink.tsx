import Link from 'next/link';

interface TraksaLogoProps {
    size?: number;
    className?: string;
}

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
        <rect width="40" height="40" rx="8" fill="#0E6CCA" />
        <rect x="11" y="7" width="6" height="22" rx="1.5" fill="white" />
        <rect x="11" y="27" width="18" height="6" rx="1.5" fill="white" />
        <rect
            x="31"
            y="28.5"
            width="4"
            height="3"
            rx="1"
            fill="white"
            fillOpacity="0.45"
        />
    </svg>
);

interface LogoLinkProps {
    href?: string;
    dark?: boolean;
}

export const LogoLink = ({ href = '/', dark = false }: LogoLinkProps) => (
    <Link href={href} className="flex items-center gap-2.5 sm:gap-3">
        <TraksaLogo size={34} />
        <span
            className={`text-lg font-bold tracking-tight sm:text-xl ${dark ? 'text-white' : ''}`}
        >
            Traksa
        </span>
    </Link>
);
