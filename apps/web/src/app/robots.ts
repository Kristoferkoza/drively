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
                // "/szkoly" without a trailing slash would also cover the public "/szkoly-jazdy"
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
