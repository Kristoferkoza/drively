import type { Metadata } from 'next';

import { Footer } from '@/components/Footer';
import { ThemeToggle } from '@/components/theme/ThemeToggle';

import { BRAND_NAME } from '@/lib/brand';

import { AuthVisualGradient } from './components/AuthVisualGradient';

export const metadata: Metadata = {
    title: 'Konto użytkownika',
    description: `Zaloguj się lub załóż konto, aby kontynuować naukę i korzystać z platformy ${BRAND_NAME}.`,
    robots: {
        index: false,
        follow: false,
    },
};

const AuthLayout = ({ children }: { children: React.ReactNode }) => {
    return (
        <div className="[&_h1]:font-heading [&_h2]:font-heading relative flex min-h-dvh w-full flex-col lg:h-dvh lg:overflow-hidden [&_h1]:tracking-tight [&_h2]:tracking-tight">
            <ThemeToggle
                compact
                className="border-border bg-surface/80 text-foreground hover:bg-muted absolute top-4 right-4 z-20 border backdrop-blur-sm"
            />

            <div className="grid w-full flex-1 grid-cols-1 lg:min-h-0 lg:grid-cols-2">
                {/* From lg only the form column scrolls beside the pinned brand panel; below it
                    the page scrolls, so the footer follows the form instead of covering its button. */}
                <main
                    id="main-content"
                    tabIndex={-1}
                    className="min-w-0 lg:overflow-y-auto"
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
