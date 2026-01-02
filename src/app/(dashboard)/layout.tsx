import { NuqsAdapter } from 'nuqs/adapters/next/app';

import { BottomNav } from './components/BottomNav';
import { Sidebar } from './components/Sidebar';

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <NuqsAdapter>
            <div className="bg-background flex min-h-screen w-full">
                <Sidebar />
                <main className="flex-1 pb-20 md:pb-0">{children}</main>
                <BottomNav />
            </div>
        </NuqsAdapter>
    );
}
