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
                // Blocking the bare "/strefa-kierowcy" prefix used to cover the
                // public content tree under the same segment, the same
                // trailing-slash mistake the comment above warns about. Only
                // the personalised routes are disallowed, one entry each, and
                // the `$` anchors the hub match to that exact URL.
                '/strefa-kierowcy$',
                '/strefa-kierowcy/moderacja',
                '/strefa-kierowcy/materialy/zapisane',
                '/strefa-kierowcy/materialy/przerobione',
                '/strefa-kierowcy/po-zdaniu/przypomnienia',
                '/strefa-kierowcy/po-zdaniu/okres-probny',
                '/strefa-kierowcy/aktualnosci/powiadomienia',
                '/api',
            ],
        },
        sitemap: absoluteUrl('/sitemap.xml'),
    };
}
