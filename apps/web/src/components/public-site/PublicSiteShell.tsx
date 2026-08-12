import type { ReactNode } from 'react';

import { cn } from '@/lib/cn';

import { PublicSiteFooter } from './PublicSiteFooter';
import {
    PublicSiteNavbar,
    type PublicSiteNavbarProps,
} from './PublicSiteNavbar';

interface PublicSiteShellProps extends PublicSiteNavbarProps {
    children: ReactNode;
    /**
     * Padding/max-width wrapper placed around the page content only, so the
     * footer below it still spans the full width. Public catalogue pages pass
     * the centered container here; landing and legal manage their own widths.
     */
    contentClassName?: string;
    /**
     * Extra classes on the scrolling <main>, e.g. `scroll-smooth` for the legal
     * documents whose in-page table of contents jumps to section anchors.
     */
    mainClassName?: string;
}

/**
 * The shared chrome for every logged-out content page: the public navbar, one
 * inner scroll region and the footer, defined once. Landing, the legal
 * documents and the public catalogue all render through here and differ only in
 * the navbar variant and the content container they pass in. Auth pages
 * (logowanie/rejestracja) are a deliberately separate split-screen layout and
 * do not use this shell.
 */
export const PublicSiteShell = ({
    children,
    contentClassName,
    mainClassName,
    ...navbar
}: PublicSiteShellProps) => (
    <div className="bg-background flex h-dvh w-full flex-col">
        <PublicSiteNavbar {...navbar} />
        <main
            id="main-content"
            tabIndex={-1}
            className={cn(
                'flex min-h-0 min-w-0 flex-1 flex-col overflow-x-hidden overflow-y-auto',
                mainClassName,
            )}
        >
            <div className={cn('grow', contentClassName)}>{children}</div>
            <PublicSiteFooter />
        </main>
    </div>
);
