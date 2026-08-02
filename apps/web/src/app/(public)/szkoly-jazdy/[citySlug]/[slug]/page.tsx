import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';

import { JsonLd } from '@/components/JsonLd';

import { SchoolLocationCard } from '@/app/(dashboard)/wyszukiwarka/szkoly/[uuid]/components/SchoolLocationCard';
import { FunnelStep } from '@/lib/funnel/FunnelStep';
import { publicRoutes } from '@/lib/routes';
import { publicPageMetadata } from '@/lib/seo/metadata';

import { getSchoolBySlug } from '../../lib/api';
import {
    buildBreadcrumbJsonLd,
    buildSchoolLocalBusinessJsonLd,
} from '../../lib/seo';
import { PublicSchoolHeader } from './components/PublicSchoolHeader';
import { PublicSchoolInquiryCard } from './components/PublicSchoolInquiryCard';
import { PublicSchoolOffersSection } from './components/PublicSchoolOffersSection';
import { PublicSchoolReviewsSection } from './components/PublicSchoolReviewsSection';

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
        // The pass rate is left out of the description entirely when the backend
        // withheld it: a search result reading "zdawalność brak danych" is worse
        // than one that simply does not mention it (L26-SEC-12).
        description: `${school.name} w mieście ${school.city}: ocena ${school.rating.toFixed(1)}/5 (${school.reviewCount} opinii)${school.passRate === null ? '' : `, zdawalność ${school.passRate}%`}. Sprawdź cennik kursów i zapisz się online.`,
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

    return (
        <div className="space-y-8">
            <JsonLd
                data={buildBreadcrumbJsonLd([
                    { name: 'Szkoły jazdy', path: '/szkoly-jazdy' },
                    {
                        name: school.city,
                        path: publicRoutes.city.format({
                            citySlug: school.citySlug,
                        }),
                    },
                    { name: school.name, path: schoolPath },
                ])}
            />
            <JsonLd data={buildSchoolLocalBusinessJsonLd(school)} />

            {/*
             * The same step the signed-in profile has recorded since
             * L26-FUNNEL-01. This is the copy of that page a stranger lands on
             * from a search engine, so leaving it uncounted made the funnel a
             * report about people who already had an account (L26-FUNNEL-02).
             */}
            <FunnelStep
                event="SCHOOL_OPENED"
                stepKey={school.uuid}
                schoolUuid={school.uuid}
            />

            <PublicSchoolHeader school={school} />

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                <div className="space-y-6 lg:col-span-2">
                    <PublicSchoolOffersSection school={school} />
                    <PublicSchoolReviewsSection school={school} />
                </div>
                <div className="space-y-6">
                    <SchoolLocationCard school={school} />
                    {school.categories.length > 0 && (
                        <PublicSchoolInquiryCard
                            schoolUuid={school.uuid}
                            schoolName={school.name}
                            categories={school.categories}
                        />
                    )}
                </div>
            </div>
        </div>
    );
};

export default PublicSchoolPage;
