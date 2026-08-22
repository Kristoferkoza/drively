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
                // public content tree under the same segment too (QA-SEO-001):
                // the same trailing-slash mistake the "/szkoly" comment above
                // warns about, just not caught here when the public routes
                // moved out from behind login. Only the personalised routes are
                // disallowed, one entry per route rather than a shared prefix,
                // because "/strefa-kierowcy/materialy" and
                // "/strefa-kierowcy/po-zdaniu" are themselves public. The `$`
                // on the hub anchors the match to that exact URL, without it a
                // bare "/strefa-kierowcy" would prefix-match every public route
                // below it again.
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
