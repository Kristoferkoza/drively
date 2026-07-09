// Kanoniczny origin publicznych stron (canonical, sitemap, JSON-LD).
// Na dev to localhost z .env.local; realna weryfikacja SEO dopiero na prodzie.
const FALLBACK_ORIGIN = 'https://drivingo.pl';

export const getSiteOrigin = (): string =>
    process.env.NEXT_PUBLIC_APP_ORIGIN || FALLBACK_ORIGIN;

export const absoluteUrl = (path: string): string =>
    new URL(path, getSiteOrigin()).toString();
