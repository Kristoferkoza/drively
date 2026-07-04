import { Footer } from '@/components/Footer';
import { LanguageSwitcher } from '@/components/i18n/LanguageSwitcher';
import { ThemeToggle } from '@/components/theme/ThemeToggle';

import { AuthVisualGradient } from './components/AuthVisualGradient';

export default async function AuthLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <div className="[&_h1]:font-archivo [&_h2]:font-archivo relative flex h-dvh w-full flex-col overflow-hidden [&_h1]:tracking-tight [&_h2]:tracking-tight">
            <div className="absolute top-4 right-4 z-20 flex items-center gap-2">
                <LanguageSwitcher
                    compact
                    className="border-border bg-surface/80 text-foreground hover:bg-muted border shadow-sm backdrop-blur-sm"
                />
                <ThemeToggle
                    compact
                    className="border-border bg-surface/80 text-foreground hover:bg-muted border shadow-sm backdrop-blur-sm"
                />
            </div>

            <div className="grid min-h-0 w-full flex-1 grid-cols-1 lg:grid-cols-2">
                {/* Only the form column scrolls; the brand panel stays pinned */}
                <main className="min-w-0 overflow-y-auto">{children}</main>
                <AuthVisualGradient />
            </div>

            <Footer />
        </div>
    );
}
