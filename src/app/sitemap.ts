import type { MetadataRoute } from 'next';

import { getPublicSitemapData } from '@/app/(public)/szkoly-jazdy/lib/api';
import { publicRoutes } from '@/lib/routes';
import { absoluteUrl } from '@/lib/site-origin';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    const staticEntries: MetadataRoute.Sitemap = [
        { url: absoluteUrl('/'), changeFrequency: 'weekly', priority: 1 },
        {
            url: absoluteUrl(publicRoutes.theoryExam.format()),
            changeFrequency: 'weekly',
            priority: 0.9,
        },
        {
            url: absoluteUrl(publicRoutes.schoolsIndex.format()),
            changeFrequency: 'daily',
            priority: 0.9,
        },
        { url: absoluteUrl('/regulamin'), changeFrequency: 'monthly' },
        {
            url: absoluteUrl('/polityka-prywatnosci'),
            changeFrequency: 'monthly',
        },
    ];

    // Awaria BE nie moze wywracac sitemapy - degradacja do wpisow statycznych.
    const data = await getPublicSitemapData().catch(() => null);
    if (!data) return staticEntries;

    return [
        ...staticEntries,
        ...data.cities.map((city) => ({
            url: absoluteUrl(
                publicRoutes.city.format({ citySlug: city.citySlug }),
            ),
            changeFrequency: 'daily' as const,
            priority: 0.8,
        })),
        ...data.schools.map((school) => ({
            url: absoluteUrl(
                publicRoutes.school.format({
                    citySlug: school.citySlug,
                    schoolSlug: school.slug,
                }),
            ),
            lastModified: school.updatedAt,
            changeFrequency: 'weekly' as const,
            priority: 0.7,
        })),
        ...data.courseOffers.map((offer) => ({
            url: absoluteUrl(
                publicRoutes.courseOffer.format({
                    citySlug: offer.citySlug,
                    schoolSlug: offer.schoolSlug,
                    courseUuid: offer.uuid,
                }),
            ),
            lastModified: offer.updatedAt,
            changeFrequency: 'weekly' as const,
            priority: 0.6,
        })),
    ];
}
