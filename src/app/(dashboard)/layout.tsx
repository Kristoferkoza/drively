// import { redirect } from 'next/navigation';

import { NuqsAdapter } from 'nuqs/adapters/next/app';

// import { getMyProfileBasic } from '@/lib/profile/basic';

import { Footer } from '../../components/Footer';
import { BottomNav } from './components/BottomNav';
import { Sidebar } from './components/Sidebar';
import { mockLearnerNavState } from './lib/mockData';

export default async function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    // const profile = await getMyProfileBasic();
    // if (!profile) {
    //     redirect('/logowanie');
    // }

    return (
        <NuqsAdapter>
            <div className="bg-background flex h-screen w-full">
                <Sidebar navState={mockLearnerNavState} />
                <div className="flex flex-1 flex-col overflow-auto">
                    <main className="grow px-4 py-6 pb-20 md:px-10 md:py-10 md:pb-4 lg:px-16">
                        {children}
                    </main>
                    <Footer className="hidden md:flex" />
                </div>
                <BottomNav navState={mockLearnerNavState} />
            </div>
        </NuqsAdapter>
    );
}
