import { redirect } from 'next/navigation';

import { LogoLink } from '@/components/LogoLink';

import { SocialOnboardingForm } from './components/SocialOnboardingForm';
import { getSocialOnboardingPreview } from './lib/api';
import { getSocialOnboardingTokenCookie } from './lib/cookies';

export default async function SocialOnboardingPage() {
    const token = await getSocialOnboardingTokenCookie();
    if (!token) redirect('/logowanie?socialAuthError=invalid_session');

    const preview = await getSocialOnboardingPreview(token);
    if (!preview) redirect('/logowanie?socialAuthError=invalid_session');

    return (
        <div className="flex min-h-full flex-col gap-8 p-6 sm:p-10 lg:justify-center">
            <div className="flex justify-center">
                <LogoLink />
            </div>

            <div className="mx-auto w-full max-w-md space-y-6">
                <div className="space-y-1 text-center">
                    <h1 className="text-2xl font-bold text-gray-950">
                        Dokończ rejestrację
                    </h1>
                    <p className="text-muted-foreground">
                        Potrzebujemy jeszcze kilku danych wymaganych do
                        korzystania z Drively.
                    </p>
                </div>

                <SocialOnboardingForm preview={preview} />
            </div>
        </div>
    );
}
