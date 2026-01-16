import { Footer } from '@/components/Footer';

import { AuthVisualGradient } from './components/AuthVisualGradient';

export default async function AuthLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    // TODO: Jeśli użytkownik jest zalogowany, przekieruj go do panelu

    return (
        <div className="flex h-screen w-full flex-col items-center overflow-auto">
            <main className="grid h-full w-full flex-1 grid-cols-1 overflow-hidden lg:grid-cols-2">
                {children}
                <AuthVisualGradient />
            </main>

            <Footer />
        </div>
    );
}
