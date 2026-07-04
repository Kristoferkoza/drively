import Link from 'next/link';

import { getTranslations } from 'next-intl/server';

import { DrivingoLogo } from '@/components/LogoLink';

import { BRAND_EMAIL, BRAND_NAME } from '@/lib/brand';

const footerLinkClass =
    'focus-ring rounded-sm text-white/60 transition-colors hover:text-white';

export const LandingFooter = async () => {
    const t = await getTranslations('landing.footer');

    return (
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
                                {t('tagline')}
                            </span>
                        </div>
                    </div>

                    <nav aria-label={t('navAriaLabel')}>
                        <ul className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
                            <li>
                                <Link
                                    href="/szkoly-jazdy"
                                    className={footerLinkClass}
                                >
                                    {t('links.schools')}
                                </Link>
                            </li>
                            <li>
                                <Link
                                    href="/polityka-prywatnosci"
                                    className={footerLinkClass}
                                >
                                    {t('links.privacyPolicy')}
                                </Link>
                            </li>
                            <li>
                                <Link
                                    href="/regulamin"
                                    className={footerLinkClass}
                                >
                                    {t('links.terms')}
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
                    {t('copyright', {
                        year: new Date().getFullYear(),
                        brand: BRAND_NAME,
                    })}
                </small>
            </div>
        </footer>
    );
};
