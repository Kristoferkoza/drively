import Link from 'next/link';

import { DrivingoLogo } from '@/components/LogoLink';

import { BRAND_EMAIL, BRAND_NAME } from '@/lib/brand';

const footerLinkClass =
    'focus-ring rounded-sm text-white/60 transition-colors hover:text-white';

export const LandingFooter = () => (
    <footer className="bg-ink px-10 py-12 lg:px-16">
        <div className="mx-auto max-w-7xl">
            <div className="flex flex-col gap-8 border-b border-white/10 pb-8 md:flex-row md:items-center md:justify-between">
                <div className="flex items-center gap-3">
                    <DrivingoLogo size={36} />
                    <div>
                        <span className="font-archivo block text-lg font-bold text-white">
                            {BRAND_NAME}
                        </span>
                        <span className="text-sm text-white/50">
                            Nauka teorii na prawo jazdy
                        </span>
                    </div>
                </div>

                <nav aria-label="Linki w stopce">
                    <ul className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
                        <li>
                            <Link
                                href="/szkoly-jazdy"
                                className={footerLinkClass}
                            >
                                Szkoły jazdy
                            </Link>
                        </li>
                        <li>
                            <Link
                                href="/polityka-prywatnosci"
                                className={footerLinkClass}
                            >
                                Polityka prywatności
                            </Link>
                        </li>
                        <li>
                            <Link href="/regulamin" className={footerLinkClass}>
                                Regulamin
                            </Link>
                        </li>
                        <li>
                            <a
                                href={`mailto:${BRAND_EMAIL}`}
                                className={footerLinkClass}
                            >
                                {BRAND_EMAIL}
                            </a>
                        </li>
                    </ul>
                </nav>
            </div>

            <small className="mt-6 block text-sm text-white/40">
                © {new Date().getFullYear()} {BRAND_NAME}. Wszelkie prawa
                zastrzeżone.
            </small>
        </div>
    </footer>
);
