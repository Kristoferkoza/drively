import { getTranslations } from 'next-intl/server';

import { cn } from '@/lib/cn';
import { getPublicApiUrl } from '@/server';
import { authApiPaths } from '@/server/api-paths/auth';

import { GoogleIcon } from './GoogleIcon';
import { SocialLoginButton } from './SocialLoginButton';
import { getSocialLoginUrl } from './socialLoginUrl';

const getGoogleLoginUrl = () =>
    getSocialLoginUrl(authApiPaths.googleLogin.format(), getPublicApiUrl());

const baseStyles = `
    relative flex justify-center items-center box-border rounded-sm h-10 w-fit mx-auto px-3 py-0 gap-2.5
    font-roboto text-sm font-medium leading-5 tracking-[0.25px]
    bg-[#131314] text-[#E3E3E3]
    border border-[#8E918F]
    outline-none
`;

const afterStyles = `
    after:absolute after:size-full
    after:bg-background after:opacity-0
    after:transition-opacity after:duration-[0.218s]
`;

const hoverStyles = `
    transition-shadow duration-[0.218s]
    hover:shadow-[0_1px_2px_0_rgba(60,64,67,0.3),_0_1px_3px_1px_rgba(60,64,67,0.15)]
    hover:after:opacity-[8%]
`;

const focusStyles = `
    focus:after:opacity-[12%] active:after:opacity-[12%]
`;

export const GoogleButton = async () => {
    const t = await getTranslations('auth.social');

    return (
        <SocialLoginButton
            href={getGoogleLoginUrl()}
            className={cn(baseStyles, afterStyles, hoverStyles, focusStyles)}
            icon={<GoogleIcon className="size-5 shrink-0" aria-hidden="true" />}
        >
            {t('continueWithGoogle')}
        </SocialLoginButton>
    );
};
