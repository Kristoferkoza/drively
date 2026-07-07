import type { ReactNode } from 'react';
import Link from 'next/link';

interface PublicSiteLinkProps {
    href: string;
    className?: string;
    children: ReactNode;
    onClick?: () => void;
}

export const PublicSiteLink = ({
    href,
    className,
    children,
    onClick,
}: PublicSiteLinkProps) => {
    if (href.startsWith('#') || href.startsWith('mailto:')) {
        return (
            <a href={href} className={className} onClick={onClick}>
                {children}
            </a>
        );
    }

    return (
        <Link href={href} className={className} onClick={onClick}>
            {children}
        </Link>
    );
};
