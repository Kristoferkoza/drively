import { SupportReportDialog } from '@/components/support/SupportReportDialog';

import { BRAND_NAME } from '@/lib/brand';
import { cn } from '@/lib/cn';
import { legalRoutes } from '@/lib/routes';

interface FooterLinkProps {
    href: string;
    label: string;
}

// One line of text each, stacked into a column on a phone, so every row takes
// the 44 px floor rather than leaving a thumb to aim at 19.
const footerLinkClass =
    'inline-flex items-center hover:underline max-sm:min-h-11';

const FooterLink = ({ href, label }: FooterLinkProps) => (
    <li>
        <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className={footerLinkClass}
        >
            {label}
        </a>
    </li>
);

export const Footer = ({ className }: { className?: string }) => {
    const currentYear = new Date().getFullYear();

    return (
        <footer
            className={cn(
                'bg-background z-10 flex w-full flex-col items-center justify-between gap-4',
                'border-border text-muted-foreground border-t py-4 text-sm',
                'sm:flex-row sm:gap-0',
                'px-4 md:px-10 lg:px-16',
                className,
            )}
        >
            <p>
                Copyright © {BRAND_NAME} {currentYear}
            </p>

            <nav aria-label="Nawigacja stopki">
                {/* Wrapping rather than stacking: the auth layout pins this
                    footer to the bottom of a phone screen, and four rows at the
                    44 px floor would take a quarter of it away from the form. */}
                <ul className="flex flex-wrap items-center justify-center gap-x-6 sm:gap-8">
                    <FooterLink
                        href={legalRoutes.terms.format()}
                        label="Regulamin"
                    />
                    <FooterLink
                        href={legalRoutes.privacy.format()}
                        label="Polityka prywatności"
                    />
                    <FooterLink
                        href={legalRoutes.accountDeletion.format()}
                        label="Usunięcie konta"
                    />
                    <li>
                        <SupportReportDialog
                            surface="WEB_APP"
                            triggerClassName={footerLinkClass}
                        />
                    </li>
                </ul>
            </nav>
        </footer>
    );
};
