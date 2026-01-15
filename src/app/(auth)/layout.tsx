import { Footer } from '@/components/Footer';

export default async function AuthLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    // TODO: Jeśli użytkownik jest zalogowany, przekieruj go do panelu

    return (
        <div className="flex h-screen w-full flex-col items-center overflow-auto">
            <main className="w-full flex-1">
                {children}
            </main>

            <Footer />
        </div>
    );
}
