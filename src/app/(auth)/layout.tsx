import { Footer } from '@/components/Footer';

import { AuthVisualGradient } from './components/AuthVisualGradient';

export default async function AuthLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <div className="[&_h1]:font-archivo [&_h2]:font-archivo flex h-dvh w-full flex-col overflow-hidden [&_h1]:tracking-tight [&_h2]:tracking-tight">
            <div className="grid min-h-0 w-full flex-1 grid-cols-1 lg:grid-cols-2">
                {/* Only the form column scrolls; the brand panel stays pinned */}
                <main className="min-w-0 overflow-y-auto">{children}</main>
                <AuthVisualGradient />
            </div>

            <Footer />
        </div>
    );
}
