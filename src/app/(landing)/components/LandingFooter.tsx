import Link from 'next/link';

export const LandingFooter = () => (
    <footer className="bg-gray-900 px-4 md:px-10 lg:px-16 py-6">
        <div className="flex flex-col items-center justify-between gap-6 md:flex-row">
            <p className="text-sm text-white">
                Copyright © Drively {new Date().getFullYear()}
            </p>

            <nav className="flex items-center gap-6 text-sm">
                <Link
                    href="/polityka-prywatnosci"
                    className="text-white transition-colors hover:underline"
                >
                    Polityka prywatności
                </Link>
                <Link
                    href="/regulamin"
                    className="text-white transition-colors hover:underline"
                >
                    Regulamin
                </Link>
                <a
                    href="mailto:kontakt@drively.example"
                    className="text-white transition-colors hover:underline"
                >
                    Kontakt
                </a>
            </nav>
        </div>
    </footer>
);
