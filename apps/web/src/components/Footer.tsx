import { SupportReportDialog } from '@/components/support/SupportReportDialog';

import { BRAND_NAME } from '@/lib/brand';
import { cn } from '@/lib/cn';

interface FooterLinkProps {
    href: string;
    label: string;
}

const FooterLink = ({ href, label }: FooterLinkProps) => (
    <li>
        <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:underline"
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
                <ul className="flex flex-col items-center gap-2 sm:flex-row sm:gap-8">
                    <FooterLink href="/regulamin" label="Regulamin" />
                    <FooterLink
                        href="/polityka-prywatnosci"
                        label="Polityka prywatności"
                    />
                    <FooterLink
                        href="/usuniecie-konta"
                        label="Usunięcie konta"
                    />
                    <li>
                        <SupportReportDialog
                            surface="WEB_APP"
                            triggerClassName="hover:underline"
                        />
                    </li>
                </ul>
            </nav>
        </footer>
    );
};
