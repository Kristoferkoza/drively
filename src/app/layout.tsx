import type { Metadata } from 'next';
import { Archivo, Manrope, Roboto } from 'next/font/google';

import { NextIntlClientProvider } from 'next-intl';
import { getLocale } from 'next-intl/server';

import './globals.css';

import { ThemeProvider } from '@/components/theme/ThemeProvider';
import { Toaster } from '@/components/ui/sonner';

import { BRAND_NAME } from '@/lib/brand';
import { getSiteOrigin } from '@/lib/site-origin';

const manrope = Manrope({
    variable: '--font-manrope',
    weight: ['400', '700'],
    subsets: ['latin', 'latin-ext', 'cyrillic'],
});

// Display face for headlines - confident, signage-like grotesk with full Polish support
// Subset cyrillic niedostepny dla Archivo w next/font/google (fallback na font systemowy dla uk)
const archivo = Archivo({
    variable: '--font-archivo',
    weight: ['400', '700'],
    subsets: ['latin', 'latin-ext'],
});

const roboto = Roboto({
    weight: ['400', '500', '700'],
    subsets: ['latin', 'latin-ext', 'cyrillic'],
    variable: '--font-roboto',
});

export const metadata: Metadata = {
    metadataBase: new URL(getSiteOrigin()),
    applicationName: BRAND_NAME,
    title: {
        template: `%s · ${BRAND_NAME}`,
        default: BRAND_NAME,
    },
    description: `${BRAND_NAME} to platforma do nauki na prawo jazdy - teoria, kursy, postęp i wszystko, czego potrzebujesz, żeby zdać egzamin.`,
    appleWebApp: {
        title: BRAND_NAME,
    },
    icons: {
        icon: '/favicon.ico',
        shortcut: '/favicon.ico',
    },
};

export default async function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    const locale = await getLocale();

    return (
        <html lang={locale} suppressHydrationWarning>
            <head>
                <meta name="apple-mobile-web-app-title" content={BRAND_NAME} />
            </head>
            <body
                className={`${manrope.variable} ${archivo.variable} ${roboto.variable} antialiased`}
            >
                <NextIntlClientProvider>
                    <ThemeProvider>
                        {children}
                        <Toaster />
                    </ThemeProvider>
                </NextIntlClientProvider>
            </body>
        </html>
    );
}
