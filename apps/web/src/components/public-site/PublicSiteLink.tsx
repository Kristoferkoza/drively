import type { ReactNode } from 'react';
import Link from 'next/link';

interface PublicSiteLinkProps {
    href: string;
    className?: string;
    children: ReactNode;
    onClick?: () => void;
    'aria-current'?: 'page';
}

export const PublicSiteLink = ({
    href,
    className,
    children,
    onClick,
    'aria-current': ariaCurrent,
}: PublicSiteLinkProps) => {
    if (href.startsWith('#') || href.startsWith('mailto:')) {
        return (
            <a
                href={href}
                className={className}
                onClick={onClick}
                aria-current={ariaCurrent}
            >
                {children}
            </a>
        );
    }

    return (
        <Link
            href={href}
            className={className}
            onClick={onClick}
            aria-current={ariaCurrent}
        >
            {children}
        </Link>
    );
};
