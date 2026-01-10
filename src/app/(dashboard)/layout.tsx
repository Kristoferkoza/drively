import { NuqsAdapter } from 'nuqs/adapters/next/app';

import { BottomNav } from './components/BottomNav';
import { Footer } from '../../components/Footer';
import { Sidebar } from './components/Sidebar';

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <NuqsAdapter>
            <div className="bg-background flex h-screen w-full">
                <Sidebar />
                <div className="flex flex-1 flex-col overflow-auto">
                    <main className="grow px-4 py-6 pb-20 md:px-10 md:py-10 md:pb-4 lg:px-16">
                        {children}
                    </main>
                    <Footer className="hidden md:flex" />
                </div>
                <BottomNav />
            </div>
        </NuqsAdapter>
    );
}
