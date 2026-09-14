import { cn } from '@/lib/cn';
import { getPublicApiUrl } from '@/server';
import { authApiPaths } from '@/server/api-paths/auth';

import { FacebookIcon } from './FacebookIcon';
import { SocialLoginButton } from './SocialLoginButton';
import { socialLoginButtonBaseStyles } from './social-login-button-styles';
import { getSocialLoginUrl } from './social-login-url';

const getFacebookLoginUrl = () =>
    getSocialLoginUrl(authApiPaths.facebookLogin.format(), getPublicApiUrl());

// #166FE0 (darker shade from the Facebook palette) instead of #1877F2 - white
// text on #1877F2 has 4.23:1 and fails WCAG AA (4.5:1); on #166FE0 it has 4.79:1.
const facebookColorStyles = `
    bg-[#166FE0] text-white border border-[#166FE0]
    after:bg-black
    hover:shadow-[0_1px_2px_0_rgba(0,0,0,0.2),_0_1px_3px_1px_rgba(0,0,0,0.15)]
`;

export const FacebookButton = () => (
    <SocialLoginButton
        href={getFacebookLoginUrl()}
        className={cn(socialLoginButtonBaseStyles, facebookColorStyles)}
        icon={<FacebookIcon className="size-5 shrink-0" aria-hidden="true" />}
    >
        Kontynuuj przy użyciu konta Facebook
    </SocialLoginButton>
);
