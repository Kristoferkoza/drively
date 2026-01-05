import Link from 'next/link';

export const LandingFooter = () => (
    <footer className="bg-gray-900 px-4 py-6 md:px-10 lg:px-16">
        <div className="flex flex-col items-center justify-between gap-6 md:flex-row">
            <p className="text-sm text-white">
                Copyright © Drively {new Date().getFullYear()}
            </p>

            <nav aria-label="Linki w stopce">
                <ul className="flex items-center gap-6 text-sm">
                    <li>
                        <Link
                            href="/polityka-prywatnosci"
                            className="focus-ring rounded-sm text-white hover:underline"
                        >
                            Polityka prywatności
                        </Link>
                    </li>
                    <li>
                        <Link
                            href="/regulamin"
                            className="focus-ring rounded-sm text-white hover:underline"
                        >
                            Regulamin
                        </Link>
                    </li>
                    <li>
                        <a
                            href="mailto:kontakt@drively.example"
                            className="focus-ring rounded-sm text-white hover:underline"
                        >
                            Kontakt
                        </a>
                    </li>
                </ul>
            </nav>
        </div>
    </footer>
);
