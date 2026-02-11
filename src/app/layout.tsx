import type { Metadata } from 'next';
import { Manrope, Roboto } from 'next/font/google';

import './globals.css';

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
    title: {
        template: '%s | Drively',
        default: 'Drively',
    },
    description:
        'Zdobądź prawo jazdy z Drively - Twoja droga do bezpiecznej i pewnej jazdy zaczyna się tutaj!',
    appleWebApp: {
        title: 'Drively',
    },
};

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html lang="pl">
            <body
                className={`${manrope.variable} ${roboto.variable} antialiased`}
            >
                {children}
                <Toaster />
            </body>
        </html>
    );
}
