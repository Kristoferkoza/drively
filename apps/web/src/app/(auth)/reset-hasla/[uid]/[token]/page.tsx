import { authPageMetadata } from '@/lib/seo/metadata';

import { AuthTopBar } from '../../../components/AuthTopBar';
import { ResetPasswordForm } from './components/ResetPasswordForm';

interface ResetPasswordPageProps {
    params: Promise<{
        uid: string;
        token: string;
    }>;
}

export const metadata = authPageMetadata(
    'Ustaw nowe hasło',
    'Ustaw nowe hasło i odzyskaj dostęp do swojego konta Drively.',
);
const ResetPasswordPage = async ({ params }: ResetPasswordPageProps) => {
    const { uid, token } = await params;

    return (
        <div className="flex min-h-full flex-col justify-center px-6 py-12 lg:px-12 xl:px-20">
            <div className="mx-auto w-full max-w-md space-y-8">
                <AuthTopBar />

                <ResetPasswordForm uid={uid} token={token} />
            </div>
        </div>
    );
};

export default ResetPasswordPage;
