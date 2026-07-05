import { redirect } from 'next/navigation';

import { getTranslations } from 'next-intl/server';

import { LogoLink } from '@/components/LogoLink';

import { BRAND_NAME } from '@/lib/brand';

import { SocialOnboardingForm } from './components/SocialOnboardingForm';
import { getSocialOnboardingPreview } from './lib/api';
import { getSocialOnboardingTokenCookie } from './lib/cookies';

export default async function SocialOnboardingPage() {
    const token = await getSocialOnboardingTokenCookie();
    if (!token) redirect('/logowanie?socialAuthError=invalid_session');

    const preview = await getSocialOnboardingPreview(token);
    if (!preview) redirect('/logowanie?socialAuthError=invalid_session');

    const t = await getTranslations('auth.socialOnboarding');

    return (
        <div className="flex flex-col gap-8 p-6 sm:p-10 lg:py-12">
            <div className="flex justify-center">
                <LogoLink />
            </div>

            <div className="mx-auto w-full max-w-md space-y-6">
                <div className="space-y-1 text-center">
                    <h1 className="text-3xl font-bold">{t('title')}</h1>
                    <p className="text-muted-foreground">
                        {t('subtitle', { brand: BRAND_NAME })}
                    </p>
                </div>

                <SocialOnboardingForm preview={preview} />
            </div>
        </div>
    );
}
