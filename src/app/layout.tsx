import type { Metadata } from 'next';
import { Manrope } from 'next/font/google';

import './globals.css';

const manrope = Manrope({
    variable: '--font-manrope',
    weight: ['400', '700'],
    subsets: ['latin'],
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
            <body className={`${manrope.variable} antialiased`}>
                {children}
            </body>
        </html>
    );
}
