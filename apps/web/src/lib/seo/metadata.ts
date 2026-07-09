import type { Metadata } from 'next';

import { BRAND_NAME } from '@/lib/brand';

type PublicPageMetadataInput = {
    title: string;
    description: string;
    canonical?: string;
};

export const publicPageMetadata = ({
    title,
    description,
    canonical,
}: PublicPageMetadataInput): Metadata => ({
    title,
    description,
    alternates: canonical ? { canonical } : undefined,
    openGraph: {
        title,
        description,
        siteName: BRAND_NAME,
        locale: 'pl_PL',
        type: 'website',
        url: canonical,
    },
    twitter: {
        card: 'summary_large_image',
        title,
        description,
    },
});

export const authPageMetadata = (
    title: string,
    description: string,
): Metadata => ({
    title,
    description,
    robots: {
        index: false,
        follow: false,
    },
});

export const privatePageMetadata = (
    title: string,
    description: string,
): Metadata => ({
    title,
    description,
    robots: {
        index: false,
        follow: false,
    },
});
