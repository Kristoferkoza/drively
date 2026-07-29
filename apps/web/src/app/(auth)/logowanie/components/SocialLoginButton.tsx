import type { ReactNode } from 'react';

import { cn } from '@/lib/cn';

type SocialLoginButtonProps = {
    children: ReactNode;
    className: string;
    href: string | null;
    icon: ReactNode;
};

const unavailableStyles = 'pointer-events-none cursor-not-allowed opacity-60';
// A tooltip on the sign-in screen used to name the environment variable that
// was missing. Nobody reading it can act on that: the person who can is
// looking at the deployment, not at this button.
const unavailableTitle =
    'Logowanie przez konto zewnętrzne jest chwilowo niedostępne. Zaloguj się adresem e-mail i hasłem.';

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
