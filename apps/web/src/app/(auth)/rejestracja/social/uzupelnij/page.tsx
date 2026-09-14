import { redirect } from 'next/navigation';

import { Heading } from '@/components/Heading';
import { LogoLink } from '@/components/LogoLink';

import { BRAND_NAME } from '@/lib/brand';
import { SOCIAL_SESSION_ERROR_HREF } from '@/lib/routes';
import { authPageMetadata } from '@/lib/seo/metadata';

import { SocialOnboardingForm } from './components/SocialOnboardingForm';
import { getSocialOnboardingPreview } from './lib/api';
import { getSocialOnboardingTokenCookie } from './lib/cookies';

export const metadata = authPageMetadata(
    'Dokończ rejestrację',
    `Uzupełnij brakujące dane, aby aktywować konto ${BRAND_NAME} po logowaniu społecznościowym.`,
);
const SocialOnboardingPage = async () => {
    const token = await getSocialOnboardingTokenCookie();
    if (!token) redirect(SOCIAL_SESSION_ERROR_HREF);

    const preview = await getSocialOnboardingPreview(token);
    if (!preview) redirect(SOCIAL_SESSION_ERROR_HREF);

    return (
        <div className="flex flex-col gap-8 p-6 sm:p-10 lg:py-12">
            <div className="flex justify-center">
                <LogoLink />
            </div>

            <div className="mx-auto w-full max-w-md space-y-6">
                <div className="space-y-1 text-center">
                    <Heading level={1}>Dokończ rejestrację</Heading>
                    <p className="text-muted-foreground">
                        Potrzebujemy jeszcze kilku danych wymaganych do
                        korzystania z {BRAND_NAME}.
                    </p>
                </div>

                <SocialOnboardingForm preview={preview} />
            </div>
        </div>
    );
};

export default SocialOnboardingPage;
