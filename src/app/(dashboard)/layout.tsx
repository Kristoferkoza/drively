import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

import { NuqsAdapter } from 'nuqs/adapters/next/app';

import { Footer } from '../../components/Footer';
import { BottomNav } from './components/BottomNav';
import { Sidebar } from './components/Sidebar';
import { getCurrentUser } from '@/server';

import { mockWorkerNavState } from './lib/mockData';

export const metadata: Metadata = {
    robots: {
        index: false,
        follow: false,
    },
};

export default async function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    const profile = await getCurrentUser();
    if (!profile) {
        redirect('/logowanie');
    }

    if (!profile.emailVerifiedAt) {
        redirect(`/sprawdz-email?email=${encodeURIComponent(profile.email)}`);
    }

    const navState = mockWorkerNavState;
    // const navState = await getDashboardNavState();

    return (
        <NuqsAdapter>
            <div className="bg-background flex h-screen w-full">
                <Sidebar navState={navState} />
                <div className="flex flex-1 flex-col overflow-auto">
                    <main className="grow px-4 py-6 pb-20 md:px-10 md:py-10 md:pb-4 lg:px-16">
                        {children}
                    </main>
                    <Footer className="hidden md:flex" />
                </div>
                <BottomNav navState={navState} />
            </div>
        </NuqsAdapter>
    );
}
