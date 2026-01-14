import { Footer } from '@/components/Footer';
import { LogoLink } from '@/components/LogoLink';

export default async function AuthLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    // TODO: Jeśli użytkownik jest zalogowany, przekieruj go do panelu

    return (
        <div className="flex h-screen w-full flex-col items-center gap-8 overflow-auto pt-8 md:gap-16 md:pt-16">
            <header>
                <LogoLink href="/logowanie" />
            </header>

            <main className="w-full flex justify-center grow px-4">{children}</main>

            <Footer />
        </div>
    );
}
