import { redirect } from 'next/navigation';

import { Footer } from '@/components/Footer';

import { getMyProfileBasic } from '@/lib/profile/basic';

import { AuthVisualGradient } from './components/AuthVisualGradient';

export default async function AuthLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const profile = await getMyProfileBasic(false);

    if (profile?.profileStatus === 'active') {
        if (profile.userType !== 'instructor') {
            redirect('/strona-glowna');
        }

        // Instructor also needs to have school selected
        if (profile.school) {
            redirect('/strona-glowna');
        } else {
            redirect('/wybierz-szkole')
        }
    }

    return (
        <div className="flex h-dvh w-full flex-col overflow-hidden">
            <main className="min-h-0 flex-1 overflow-y-auto">
                <div className="grid min-h-full w-full grid-cols-1 lg:grid-cols-2">
                    {children}
                    <AuthVisualGradient />
                </div>
            </main>

            <Footer />
        </div>
    );
}
