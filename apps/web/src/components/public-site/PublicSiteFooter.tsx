import { BrandLogo } from '@/components/LogoLink';
import { SupportReportDialog } from '@/components/support/SupportReportDialog';

import { BRAND_NAME } from '@/lib/brand';

import { PublicSiteLink } from './PublicSiteLink';
import {
    footerLegalLinks,
    footerMainLinks,
    footerUtilityLinks,
} from './navigation';

// Every link here is one line of text, 19 to 22 px tall. On a phone they stack
// into a column a thumb has to hit, so each row takes the floor.
const footerLinkClass =
    'focus-visible:focus-ring inline-flex items-center rounded-md text-white/60 transition-colors hover:text-white max-sm:min-h-11';

export const PublicSiteFooter = () => (
    <footer className="bg-ink px-10 py-12 lg:px-16">
        <div className="mx-auto max-w-7xl">
            <div className="flex flex-col gap-8 border-b border-white/10 pb-8 md:flex-row md:items-center md:justify-between">
                <div className="flex items-center gap-3">
                    <BrandLogo size={36} />

                    <div>
                        <span className="font-heading block text-lg font-bold text-white">
                            {BRAND_NAME}
                        </span>
                        <span className="text-sm text-white/50">
                            Cała droga do prawa jazdy w jednym miejscu
                        </span>
                    </div>
                </div>

                <nav aria-label="Linki główne w stopce">
                    <ul className="flex flex-wrap gap-x-6 gap-y-2">
                        {footerMainLinks.map((link) => (
                            <li key={link.href}>
                                <PublicSiteLink
                                    href={link.href}
                                    className={footerLinkClass}
                                >
                                    {link.label}
                                </PublicSiteLink>
                            </li>
                        ))}
                    </ul>
                </nav>
            </div>

            <div className="mt-6 space-y-3 text-sm">
                <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                    {/* 40% white is quiet enough to fail AA, and axe only caught it
                    on some page heights because the alpha makes the computed
                    background depend on which ancestor it lands over. 70% reads
                    just as secondary and stops depending on the layout. */}
                    <small className="text-white/70">
                        © {new Date().getFullYear()} {BRAND_NAME}. Wszelkie
                        prawa zastrzeżone.
                    </small>

                    <nav aria-label="Informacje prawne i kontakt">
                        <ul className="flex flex-wrap gap-x-6 gap-y-2">
                            {footerLegalLinks.map((link) => (
                                <li key={link.href}>
                                    <PublicSiteLink
                                        href={link.href}
                                        className={footerLinkClass}
                                    >
                                        {link.label}
                                    </PublicSiteLink>
                                </li>
                            ))}
                            <li>
                                <SupportReportDialog
                                    surface="WEB_PUBLIC"
                                    triggerClassName={footerLinkClass}
                                />
                            </li>
                        </ul>
                    </nav>
                </div>

                <nav aria-label="Konto i licencje">
                    <ul className="flex flex-wrap gap-x-6 gap-y-2">
                        {footerUtilityLinks.map((link) => (
                            <li key={link.href}>
                                <PublicSiteLink
                                    href={link.href}
                                    className={footerLinkClass}
                                >
                                    {link.label}
                                </PublicSiteLink>
                            </li>
                        ))}
                    </ul>
                </nav>
            </div>
        </div>
    </footer>
);
