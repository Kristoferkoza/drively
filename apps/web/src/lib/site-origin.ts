// Canonical origin of the public pages (canonical tags, sitemap, JSON-LD).
// On dev this is localhost from .env.local; SEO can only really be verified in
// production.
const FALLBACK_ORIGIN = 'https://drively.pl';

export const getSiteOrigin = (): string =>
    process.env.NEXT_PUBLIC_APP_ORIGIN || FALLBACK_ORIGIN;

export const absoluteUrl = (path: string): string =>
    new URL(path, getSiteOrigin()).toString();
