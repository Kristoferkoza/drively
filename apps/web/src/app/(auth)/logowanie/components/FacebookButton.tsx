import { cn } from '@/lib/cn';
import { getPublicApiUrl } from '@/server';
import { authApiPaths } from '@/server/api-paths/auth';

import { FacebookIcon } from './FacebookIcon';
import { SocialLoginButton } from './SocialLoginButton';
import { getSocialLoginUrl } from './socialLoginUrl';

const getFacebookLoginUrl = () =>
    getSocialLoginUrl(authApiPaths.facebookLogin.format(), getPublicApiUrl());

const baseStyles = `
    relative flex justify-center items-center box-border rounded-md h-10 w-fit mx-auto px-3 py-0 gap-2.5
    font-roboto text-sm font-medium leading-5 tracking-[0.25px]
    bg-[#166FE0] text-white
    border border-[#166FE0]
    outline-none
`;
// #166FE0 (darker shade from the Facebook palette) instead of #1877F2 - white
// text on #1877F2 has 4.23:1 and fails WCAG AA (4.5:1); on #166FE0 it has 4.79:1.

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
    focus-visible:focus-ring
    focus:after:opacity-[12%] active:after:opacity-[12%]
`;

export const FacebookButton = () => (
    <SocialLoginButton
        href={getFacebookLoginUrl()}
        className={cn(baseStyles, afterStyles, hoverStyles, focusStyles)}
        icon={<FacebookIcon className="size-5 shrink-0" aria-hidden="true" />}
    >
        Kontynuuj przy użyciu konta Facebook
    </SocialLoginButton>
);
