import { getTranslations } from 'next-intl/server';

import { cn } from '@/lib/cn';
import { getPublicApiUrl } from '@/server';
import { authApiPaths } from '@/server/api-paths/auth';

import { FacebookIcon } from './FacebookIcon';
import { SocialLoginButton } from './SocialLoginButton';
import { getSocialLoginUrl } from './socialLoginUrl';

const getFacebookLoginUrl = () =>
    getSocialLoginUrl(authApiPaths.facebookLogin.format(), getPublicApiUrl());

const baseStyles = `
    relative flex justify-center items-center box-border rounded-sm h-10 w-fit mx-auto px-3 py-0 gap-2.5
    font-roboto text-sm font-medium leading-5 tracking-[0.25px]
    bg-[#1877F2] text-white
    border border-[#1877F2]
    outline-none
`;

const afterStyles = `
    after:absolute after:size-full
    after:bg-black after:opacity-0
    after:transition-opacity after:duration-[0.218s]
`;

const hoverStyles = `
    transition-shadow duration-[0.218s]
    hover:shadow-[0_1px_2px_0_rgba(0,0,0,0.2),_0_1px_3px_1px_rgba(0,0,0,0.15)]
    hover:after:opacity-[8%]
`;

const focusStyles = `
    focus:after:opacity-[12%] active:after:opacity-[12%]
`;

export const FacebookButton = async () => {
    const t = await getTranslations('auth.social');

    return (
        <SocialLoginButton
            href={getFacebookLoginUrl()}
            className={cn(baseStyles, afterStyles, hoverStyles, focusStyles)}
            icon={
                <FacebookIcon className="size-5 shrink-0" aria-hidden="true" />
            }
        >
            {t('continueWithFacebook')}
        </SocialLoginButton>
    );
};
