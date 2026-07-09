import Link from 'next/link';

import { ArrowLeft } from 'lucide-react';

import { LogoLink } from '@/components/LogoLink';
import { Button } from '@/components/ui/button';

import { authPageMetadata } from '@/lib/seo/metadata';

import { ResetPasswordForm } from './components/ResetPasswordForm';

interface ResetPasswordPageProps {
    params: Promise<{
        uid: string;
        token: string;
    }>;
}

export const metadata = authPageMetadata(
    'Ustaw nowe hasło',
    'Ustaw nowe hasło i odzyskaj dostęp do swojego konta Drivingo.',
);
const ResetPasswordPage = async ({
    params,
}: ResetPasswordPageProps) => {
    const { uid, token } = await params;

    return (
        <div className="flex min-h-full flex-col justify-center px-6 py-12 lg:px-12 xl:px-20">
            <div className="mx-auto w-full max-w-md space-y-8">
                <div className="flex w-full items-center justify-between">
                    <LogoLink />

                    <Button variant="link" asChild>
                        <Link href="/logowanie">
                            <ArrowLeft
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                            Powrót do logowania
                        </Link>
                    </Button>
                </div>

                <ResetPasswordForm uid={uid} token={token} />
            </div>
        </div>
    );
};

export default ResetPasswordPage;
