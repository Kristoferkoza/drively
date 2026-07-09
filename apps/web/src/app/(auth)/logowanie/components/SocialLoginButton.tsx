import type { ReactNode } from 'react';

import { cn } from '@/lib/cn';

type SocialLoginButtonProps = {
    children: ReactNode;
    className: string;
    href: string | null;
    icon: ReactNode;
};

const unavailableStyles = 'pointer-events-none cursor-not-allowed opacity-60';
const unavailableTitle =
    'Logowanie społecznościowe jest niedostępne, ponieważ PUBLIC_API_URL nie jest skonfigurowany jako pełny adres URL backendu.';

export const SocialLoginButton = ({
    children,
    className,
    href,
    icon,
}: SocialLoginButtonProps) => {
    const content = (
        <>
            {icon}
            {children}
        </>
    );

    if (!href) {
        return (
            <span
                aria-disabled="true"
                className={cn(className, unavailableStyles)}
                title={unavailableTitle}
            >
                {content}
            </span>
        );
    }

    return (
        <a href={href} className={className}>
            {content}
        </a>
    );
};
