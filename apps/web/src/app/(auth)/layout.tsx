import type { Metadata } from 'next';

import { Footer } from '@/components/Footer';
import { ThemeToggle } from '@/components/theme/ThemeToggle';

import { AuthVisualGradient } from './components/AuthVisualGradient';

export const metadata: Metadata = {
    title: 'Konto użytkownika',
    description:
        'Zaloguj się lub załóż konto, aby kontynuować naukę i korzystać z platformy Drivingo.',
    robots: {
        index: false,
        follow: false,
    },
};

const AuthLayout = async ({ children }: { children: React.ReactNode }) => {
    return (
        <div className="[&_h1]:font-archivo [&_h2]:font-archivo relative flex h-dvh w-full flex-col overflow-hidden [&_h1]:tracking-tight [&_h2]:tracking-tight">
            <ThemeToggle
                compact
                className="border-border bg-surface/80 text-foreground hover:bg-muted absolute top-4 right-4 z-20 border shadow-sm backdrop-blur-sm"
            />

            <div className="grid min-h-0 w-full flex-1 grid-cols-1 lg:grid-cols-2">
                {/* Only the form column scrolls; the brand panel stays pinned */}
                <main
                    id="main-content"
                    tabIndex={-1}
                    className="min-w-0 overflow-y-auto"
                >
                    {children}
                </main>
                <AuthVisualGradient />
            </div>

            <Footer />
        </div>
    );
};

export default AuthLayout;
