import type { Metadata, Viewport } from 'next';
import { Archivo, Manrope, Roboto } from 'next/font/google';

import './globals.css';

import { SkipLink } from '@/components/SkipLink';
import { ThemeProvider } from '@/components/theme/ThemeProvider';
import { Toaster } from '@/components/ui/sonner';

import { BRAND_NAME } from '@/lib/brand';
import { isModuleEnabled } from '@/lib/feature-flags';
import { getSiteOrigin } from '@/lib/site-origin';

// Polish validation messages for every schema (server: renderowanie i server actions).
import '@/lib/zod-pl';

const manrope = Manrope({
    variable: '--font-manrope',
    weight: ['400', '700'],
    subsets: ['latin', 'latin-ext'],
});

// Named after the family, like Manrope: `globals.css` maps the role with
// `--font-heading: var(--font-archivo)`, and publishing `--font-heading` here would
// overwrite that line with an undefined value.
const archivo = Archivo({
    variable: '--font-archivo',
    weight: ['400', '700'],
    subsets: ['latin', 'latin-ext'],
});

// Social-brand buttons only (Google/Facebook require Roboto Medium);
// remaining weights are cut from the bundle..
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

const siteDescription = isModuleEnabled('marketplace')
    ? `${BRAND_NAME} pomaga zdać prawo jazdy: ucz się teorii, porównuj szkoły jazdy, zapisuj się na kurs i śledź postępy w jednym miejscu.`
    : `${BRAND_NAME} pomaga zdać prawo jazdy: ucz się teorii, miej kurs w swojej szkole jazdy pod ręką i śledź postępy w jednym miejscu.`;

export const metadata: Metadata = {
    metadataBase: new URL(getSiteOrigin()),
    applicationName: BRAND_NAME,
    title: {
        template: `%s · ${BRAND_NAME}`,
        default: `${BRAND_NAME} - prawo jazdy, teoria i szkoły jazdy`,
    },
    description: siteDescription,
    appleWebApp: {
        title: BRAND_NAME,
    },
    openGraph: {
        title: `${BRAND_NAME} - prawo jazdy, teoria i szkoły jazdy`,
        description: siteDescription,
        siteName: BRAND_NAME,
        locale: 'pl_PL',
        type: 'website',
    },
    twitter: {
        card: 'summary_large_image',
        title: `${BRAND_NAME} - prawo jazdy, teoria i szkoły jazdy`,
        description: siteDescription,
    },
    // No `icons` field: while it exists, Next drops the icon0, icon1 and apple-icon files in this folder.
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
