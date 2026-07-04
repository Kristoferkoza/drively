import type { MetadataRoute } from 'next';

import { absoluteUrl } from '@/lib/site-origin';

export default function robots(): MetadataRoute.Robots {
    return {
        rules: {
            userAgent: '*',
            allow: '/',
            disallow: [
                '/strona-glowna',
                '/moje-kursy',
                '/teoria',
                '/wyszukiwarka',
                // "/szkoly" bez ukosnika objeloby tez publiczne "/szkoly-jazdy"
                '/szkoly/',
                '/profil',
                '/powiadomienia',
                '/platnosci',
                '/strefa-kierowcy',
                '/api',
            ],
        },
        sitemap: absoluteUrl('/sitemap.xml'),
    };
}
