import type { MetadataRoute } from 'next';

import { learnerJourneyStepGuides } from '@/app/(public)/strefa-kierowcy/droga-do-prawa-jazdy/lib/step-guides';
import { getPublicDriverZonePosts } from '@/app/(public)/strefa-kierowcy/lib/api';
import { getPublicSitemapData } from '@/app/(public)/szkoly-jazdy/lib/api';
import { isModuleEnabled } from '@/lib/feature-flags';
import { driverZoneRoutes, legalRoutes, publicRoutes } from '@/lib/routes';
import { absoluteUrl } from '@/lib/site-origin';

// The backend caps a page at 100, and a sitemap that silently stops at the
// hundredth article would look complete while hiding the rest. When the archive
// grows past this, paging the feed is the fix, not a bigger number.
const SITEMAP_ARTICLE_LIMIT = 100;

// Guides are listed by hand, not guessed, so a renamed one never becomes an advertised
// 404; one step of the journey, one address. Then every published article by uuid;
// a backend outage degrades to the static pages.
const driverZoneEntries = async (): Promise<MetadataRoute.Sitemap> => {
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

    return [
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
        ...[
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
        })),
    ];
};

/**
 * The public catalogue: its index, then every city, school and course offer
 * the backend lists. A BE outage must not break the sitemap, so it degrades to
 * the index alone.
 */
const marketplaceEntries = async (): Promise<MetadataRoute.Sitemap> => {
    const index: MetadataRoute.Sitemap = [
        {
            url: absoluteUrl(publicRoutes.schoolsIndex.format()),
            changeFrequency: 'daily',
            priority: 0.9,
        },
    ];

    const data = await getPublicSitemapData().catch(() => null);
    if (!data) return index;

    return [
        ...index,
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
};

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    // What the pilot keeps public: the landing, the mock exam, the page for schools and the
    // legal documents. Module trees join only while their flag is on, so a route the proxy
    // answers 404 for never reaches a search engine; legal documents come from the registry.
    const entries: MetadataRoute.Sitemap = [
        { url: absoluteUrl('/'), changeFrequency: 'weekly', priority: 1 },
        {
            url: absoluteUrl(publicRoutes.theoryExam.format()),
            changeFrequency: 'weekly',
            priority: 0.9,
        },
        // The pilot's sales page: the one public address that has to be findable
        // while the catalogue is off.
        {
            url: absoluteUrl(publicRoutes.forSchools.format()),
            changeFrequency: 'monthly',
            priority: 0.8,
        },
        ...Object.values(legalRoutes).map((route) => ({
            url: absoluteUrl(route.format()),
            changeFrequency: 'monthly' as const,
        })),
    ];

    if (isModuleEnabled('driverZone')) {
        entries.push(...(await driverZoneEntries()));
    }
    if (isModuleEnabled('marketplace')) {
        entries.push(...(await marketplaceEntries()));
    }

    return entries;
}
