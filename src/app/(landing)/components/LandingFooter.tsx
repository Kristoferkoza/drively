import Link from 'next/link';

import { DrivingoLogo } from '@/components/LogoLink';

import { BRAND_EMAIL, BRAND_NAME } from '@/lib/brand';

const footerLinkClass =
    'focus-ring rounded-sm text-white/60 transition-colors hover:text-white';

interface FooterLinkProps {
    href: string;
    children: React.ReactNode;
}

const FooterLink = ({ href, children }: FooterLinkProps) => {
    if (href.startsWith('mailto:')) {
        return (
            <a href={href} className={footerLinkClass}>
                {children}
            </a>
        );
    }

    return (
        <Link href={href} className={footerLinkClass}>
            {children}
        </Link>
    );
};

const legalLinks = [
    {
        href: '/polityka-prywatnosci',
        label: 'Polityka prywatności',
    },
    {
        href: '/regulamin',
        label: 'Regulamin',
    },
    {
        href: `mailto:${BRAND_EMAIL}`,
        label: BRAND_EMAIL,
    },
];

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

                <nav aria-label="Linki główne w stopce">
                    <ul className="flex flex-wrap gap-x-6 gap-y-2">
                        <li>
                            <FooterLink href="/egzamin-teoretyczny">
                                Egzamin teoretyczny
                            </FooterLink>
                        </li>
                        <li>
                            <FooterLink href="/szkoly-jazdy">
                                Szkoły jazdy
                            </FooterLink>
                        </li>
                    </ul>
                </nav>
            </div>

            <div className="mt-6 flex flex-col gap-4 text-sm md:flex-row md:items-center md:justify-between">
                <small className="text-white/40">
                    © {new Date().getFullYear()} {BRAND_NAME}. Wszelkie prawa
                    zastrzeżone.
                </small>

                <nav aria-label="Informacje prawne i kontakt">
                    <ul className="flex flex-wrap gap-x-6 gap-y-2">
                        {legalLinks.map((link) => (
                            <li key={link.href}>
                                <FooterLink href={link.href}>
                                    {link.label}
                                </FooterLink>
                            </li>
                        ))}
                    </ul>
                </nav>
            </div>
        </div>
    </footer>
);
