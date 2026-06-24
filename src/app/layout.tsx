import type { Metadata } from 'next';
import { Manrope, Roboto } from 'next/font/google';

import './globals.css';

import { ThemeProvider } from '@/components/theme/ThemeProvider';
import { Toaster } from '@/components/ui/sonner';

const manrope = Manrope({
    variable: '--font-manrope',
    weight: ['400', '700'],
    subsets: ['latin'],
});

const roboto = Roboto({
    weight: ['400', '500', '700'],
    subsets: ['latin'],
    variable: '--font-roboto',
});

export const metadata: Metadata = {
    metadataBase: new URL('https://traksa.pl'),
    applicationName: 'Traksa',
    title: {
        template: '%s · Traksa',
        default: 'Traksa',
    },
    description:
        'Traksa to platforma do nauki na prawo jazdy — teoria, kursy, postęp i wszystko, czego potrzebujesz, żeby zdać egzamin.',
    appleWebApp: {
        title: 'Traksa',
    },
    icons: {
        icon: '/favicon.ico',
        shortcut: '/favicon.ico',
    },
};

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html lang="pl" suppressHydrationWarning>
            <head>
                <meta name="apple-mobile-web-app-title" content="Traksa" />
            </head>
            <body
                className={`${manrope.variable} ${roboto.variable} antialiased`}
            >
                <ThemeProvider>
                    {children}
                    <Toaster />
                </ThemeProvider>
            </body>
        </html>
    );
}
