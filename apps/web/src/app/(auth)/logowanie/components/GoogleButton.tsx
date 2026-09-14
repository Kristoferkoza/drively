import { cn } from '@/lib/cn';
import { getPublicApiUrl } from '@/server';
import { authApiPaths } from '@/server/api-paths/auth';

import { GoogleIcon } from './GoogleIcon';
import { SocialLoginButton } from './SocialLoginButton';
import { socialLoginButtonBaseStyles } from './social-login-button-styles';
import { getSocialLoginUrl } from './social-login-url';

const getGoogleLoginUrl = () =>
    getSocialLoginUrl(authApiPaths.googleLogin.format(), getPublicApiUrl());

const googleColorStyles = `
    bg-[#131314] text-[#E3E3E3] border border-[#8E918F]
    after:bg-background
    hover:shadow-[0_1px_2px_0_rgba(60,64,67,0.3),_0_1px_3px_1px_rgba(60,64,67,0.15)]
`;

export const GoogleButton = () => (
    <SocialLoginButton
        href={getGoogleLoginUrl()}
        className={cn(socialLoginButtonBaseStyles, googleColorStyles)}
        icon={<GoogleIcon className="size-5 shrink-0" aria-hidden="true" />}
    >
        Kontynuuj przy użyciu konta Google
    </SocialLoginButton>
);
