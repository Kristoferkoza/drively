import Link from 'next/link';

export const LandingFooter = () => (
    <footer className="bg-gray-950 px-10 py-8 lg:px-16">
        <div className="flex flex-col items-center justify-between gap-6 md:flex-row">
            <small className="text-sm text-white/60">
                Copyright © Traksa {new Date().getFullYear()}
            </small>

            <nav aria-label="Linki w stopce">
                <ul className="flex items-center gap-6 text-sm">
                    <li>
                        <Link
                            href="/polityka-prywatnosci"
                            className="focus-ring rounded-sm text-white/60 transition-colors hover:text-white"
                        >
                            Polityka prywatności
                        </Link>
                    </li>
                    <li>
                        <Link
                            href="/regulamin"
                            className="focus-ring rounded-sm text-white/60 transition-colors hover:text-white"
                        >
                            Regulamin
                        </Link>
                    </li>
                    <li>
                        <a
                            href="mailto:kontakt@traksa.pl"
                            className="focus-ring rounded-sm text-white/60 transition-colors hover:text-white"
                        >
                            kontakt@traksa.pl
                        </a>
                    </li>
                </ul>
            </nav>
        </div>
    </footer>
);
