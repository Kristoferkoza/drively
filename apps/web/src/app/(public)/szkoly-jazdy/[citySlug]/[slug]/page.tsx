import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';

import { Breadcrumbs } from '@/components/Breadcrumbs';
import { JsonLd } from '@/components/JsonLd';
import { SchoolDetails } from '@/components/school-profile/SchoolDetails';
import { PUBLIC_SEARCH_CAPABILITIES } from '@/components/school-search/capabilities';

import { publicRoutes } from '@/lib/routes';
import { publicPageMetadata } from '@/lib/seo/metadata';

import { getSchoolBySlug } from '../../lib/api';
import {
    buildBreadcrumbJsonLd,
    buildSchoolLocalBusinessJsonLd,
    buildSchoolMetaDescription,
} from '../../lib/seo';

export const revalidate = 3600;

interface SchoolPageProps {
    params: Promise<{ citySlug: string; slug: string }>;
}

export async function generateMetadata({
    params,
}: SchoolPageProps): Promise<Metadata> {
    const { citySlug, slug } = await params;
    const school = await getSchoolBySlug(slug);
    if (!school || school.citySlug !== citySlug) return {};

    return publicPageMetadata({
        title: `${school.name} - szkoła jazdy ${school.city} | opinie i cennik`,
        description: buildSchoolMetaDescription(school),
        canonical: publicRoutes.school.format({
            citySlug,
            schoolSlug: slug,
        }),
    });
}

const PublicSchoolPage = async ({ params }: SchoolPageProps) => {
    const { citySlug, slug } = await params;
    const school = await getSchoolBySlug(slug);
    if (!school) notFound();

    // Wrong citySlug in URL -> 308 to the canonical path (one version for Google)
    if (school.citySlug !== citySlug) {
        permanentRedirect(
            publicRoutes.school.format({
                citySlug: school.citySlug,
                schoolSlug: school.slug,
            }),
        );
    }

    const schoolPath = publicRoutes.school.format({
        citySlug: school.citySlug,
        schoolSlug: school.slug,
    });
    const breadcrumbItems = [
        { name: 'Szkoły jazdy', path: publicRoutes.schoolsIndex.format() },
        {
            name: school.city,
            path: publicRoutes.city.format({ citySlug: school.citySlug }),
        },
        { name: school.name, path: schoolPath },
    ];

    return (
        <div className="space-y-8">
            <Breadcrumbs items={breadcrumbItems} />
            <JsonLd data={buildBreadcrumbJsonLd(breadcrumbItems)} />
            <JsonLd data={buildSchoolLocalBusinessJsonLd(school)} />

            <SchoolDetails
                school={school}
                capabilities={PUBLIC_SEARCH_CAPABILITIES}
                selectedCategory={null}
                selectedCourseMode={null}
            />
        </div>
    );
};

export default PublicSchoolPage;
