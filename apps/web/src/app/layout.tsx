import type { Metadata, Viewport } from 'next';
import { Archivo, Manrope, Roboto } from 'next/font/google';

import './globals.css';

import { SkipLink } from '@/components/SkipLink';
import { ThemeProvider } from '@/components/theme/ThemeProvider';
import { Toaster } from '@/components/ui/sonner';

import { BRAND_NAME } from '@/lib/brand';
import { getSiteOrigin } from '@/lib/site-origin';

// Polish validation messages for every schema (server: renderowanie i server actions).
import '@/lib/zod-pl';

const manrope = Manrope({
    variable: '--font-manrope',
    weight: ['400', '700'],
    subsets: ['latin', 'latin-ext'],
});

/*
 * Display face for headlines: a confident, signage-like grotesk with full
 * Polish support.
 *
 * The variable is named after the family, not after the role, exactly like
 * Manrope above. `globals.css` owns the role mapping and reads
 * `--font-heading: var(--font-archivo)`; publishing the face directly as
 * `--font-heading` made that line overwrite the real value with an undefined
 * one, so every heading in the product silently fell back to Manrope while the
 * font was still being downloaded.
 */
const archivo = Archivo({
    variable: '--font-archivo',
    weight: ['400', '700'],
    subsets: ['latin', 'latin-ext'],
});

// Social-brand buttons only (Google/Facebook require Roboto Medium);
// remaining weights are cut from the bundle. L26-DS-02.
const roboto = Roboto({
    weight: ['500'],
    subsets: ['latin', 'latin-ext'],
    variable: '--font-roboto',
});

// Browser chrome follows the page theme. Without this Android painted it white
// in dark mode too, and the manifest declared white for both themes.
export const viewport: Viewport = {
    themeColor: [
        { media: '(prefers-color-scheme: light)', color: '#F5F7FA' },
        { media: '(prefers-color-scheme: dark)', color: '#0B1628' },
    ],
};

export const metadata: Metadata = {
    metadataBase: new URL(getSiteOrigin()),
    applicationName: BRAND_NAME,
    title: {
        template: `%s · ${BRAND_NAME}`,
        default: `${BRAND_NAME} - prawo jazdy, teoria i szkoły jazdy`,
    },
    description: `${BRAND_NAME} pomaga zdać prawo jazdy: ucz się teorii, porównuj szkoły jazdy, zapisuj się na kurs i śledź postępy w jednym miejscu.`,
    appleWebApp: {
        title: BRAND_NAME,
    },
    openGraph: {
        title: `${BRAND_NAME} - prawo jazdy, teoria i szkoły jazdy`,
        description: `${BRAND_NAME} pomaga zdać prawo jazdy: ucz się teorii, porównuj szkoły jazdy, zapisuj się na kurs i śledź postępy w jednym miejscu.`,
        siteName: BRAND_NAME,
        locale: 'pl_PL',
        type: 'website',
    },
    twitter: {
        card: 'summary_large_image',
        title: `${BRAND_NAME} - prawo jazdy, teoria i szkoły jazdy`,
        description: `${BRAND_NAME} pomaga zdać prawo jazdy: ucz się teorii, porównuj szkoły jazdy, zapisuj się na kurs i śledź postępy w jednym miejscu.`,
    },
    icons: {
        icon: '/favicon.ico',
        shortcut: '/favicon.ico',
    },
};

const RootLayout = ({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) => {
    return (
        <html lang="pl" suppressHydrationWarning>
            <head>
                <meta name="apple-mobile-web-app-title" content={BRAND_NAME} />
            </head>
            <body
                className={`${manrope.variable} ${archivo.variable} ${roboto.variable} antialiased`}
            >
                <ThemeProvider>
                    <SkipLink />
                    {children}
                    <Toaster />
                </ThemeProvider>
            </body>
        </html>
    );
};

export default RootLayout;
