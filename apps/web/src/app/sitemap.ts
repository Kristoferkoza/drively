import type { MetadataRoute } from 'next';

import { learnerJourneyStepGuides } from '@/app/(public)/strefa-kierowcy/droga-do-prawa-jazdy/lib/stepGuides';
import { getPublicDriverZonePosts } from '@/app/(public)/strefa-kierowcy/lib/api';
import { getPublicSitemapData } from '@/app/(public)/szkoly-jazdy/lib/api';
import { driverZoneRoutes, legalRoutes, publicRoutes } from '@/lib/routes';
import { absoluteUrl } from '@/lib/site-origin';

// The backend caps a page at 100, and a sitemap that silently stops at the
// hundredth article would look complete while hiding the rest. When the archive
// grows past this, paging the feed is the fix, not a bigger number.
const SITEMAP_ARTICLE_LIMIT = 100;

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
        // The driver zone guides that left the panel for the public tree
        // (L26-DZ-04). Listed one by one rather than generated: these are hand
        // written pages, and a sitemap that guesses which of them exist would
        // start advertising a 404 the moment one is renamed.
        // One step of the journey, one address (L26-DZ-05): "jak wyrobić PKK"
        // is a question somebody types into a search engine, and it deserves a
        // page rather than an anchor halfway down a plan.
        ...learnerJourneyStepGuides.map((guide) => ({
            url: absoluteUrl(
                driverZoneRoutes.learnerJourneyStep.format({
                    stepSlug: guide.slug,
                }),
            ),
            changeFrequency: 'monthly' as const,
            priority: 0.7,
        })),
        ...[
            driverZoneRoutes.learnerJourney,
            driverZoneRoutes.formalities,
            driverZoneRoutes.exam,
            driverZoneRoutes.afterPassing,
            driverZoneRoutes.hazardTraining,
            driverZoneRoutes.legalUpdates,
            driverZoneRoutes.educationalMaterials,
        ].map((route) => ({
            url: absoluteUrl(route.format()),
            changeFrequency: 'weekly' as const,
            priority: 0.7,
        })),
        // Every legal document, straight from the registry: a document a buyer
        // must accept is one a search engine should be able to reach, and
        // listing them by hand is how one of them stayed unwritten.
        ...Object.values(legalRoutes).map((route) => ({
            url: absoluteUrl(route.format()),
            changeFrequency: 'monthly' as const,
        })),
    ];

    // Every published article, by uuid (L26-DZ-04). These are the pages worth
    // finding through a search engine: somebody typing a change in the rules
    // lands on the article about it rather than on a listing they then have to
    // filter. Same degrade-to-static rule as below.
    const [legalUpdates, materials] = await Promise.all([
        getPublicDriverZonePosts({
            kind: 'LEGAL_UPDATE',
            sort: 'NEWEST',
            limit: SITEMAP_ARTICLE_LIMIT,
            offset: 0,
        }).catch(() => null),
        getPublicDriverZonePosts({
            kind: 'EDUCATIONAL_MATERIAL',
            sort: 'NEWEST',
            limit: SITEMAP_ARTICLE_LIMIT,
            offset: 0,
        }).catch(() => null),
    ]);

    const articleEntries: MetadataRoute.Sitemap = [
        ...(legalUpdates?.items ?? []).map((post) => ({
            post,
            url: driverZoneRoutes.legalUpdateDetails.format({
                postUuid: post.uuid,
            }),
        })),
        ...(materials?.items ?? []).map((post) => ({
            post,
            url: driverZoneRoutes.educationalMaterialDetails.format({
                postUuid: post.uuid,
            }),
        })),
    ].map(({ post, url }) => ({
        url: absoluteUrl(url),
        lastModified: post.publishedAt ?? undefined,
        changeFrequency: 'monthly' as const,
        priority: 0.6,
    }));

    // A BE outage must not break the sitemap - degrade to static entries.
    const data = await getPublicSitemapData().catch(() => null);
    if (!data) return [...staticEntries, ...articleEntries];

    return [
        ...articleEntries,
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
