import type { ReactNode } from 'react';

import { getTranslations } from 'next-intl/server';

import { cn } from '@/lib/cn';

type SocialLoginButtonProps = {
    children: ReactNode;
    className: string;
    href: string | null;
    icon: ReactNode;
};

const unavailableStyles = 'pointer-events-none cursor-not-allowed opacity-60';

export const SocialLoginButton = async ({
    children,
    className,
    href,
    icon,
}: SocialLoginButtonProps) => {
    const t = await getTranslations('auth.social');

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
                title={t('unavailableTitle')}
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
