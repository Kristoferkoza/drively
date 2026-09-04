import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';

import { Breadcrumbs } from '@/components/Breadcrumbs';
import { JsonLd } from '@/components/JsonLd';
import { SchoolInquiryCard } from '@/components/school-profile/inquiry/SchoolInquiryCard';

import { getCourseSaleBlockedReason } from '@/app/(dashboard)/wyszukiwarka/kursy/[uuid]/lib/course-purchase-availability';
import { describeSeatsLeft } from '@/lib/course-seats';
import { formatMoney } from '@/lib/formatters/money';
import { FunnelStep } from '@/lib/funnel/FunnelStep';
import { publicRoutes, searchRoutes } from '@/lib/routes';
import { publicPageMetadata } from '@/lib/seo/metadata';

import { getPublicCourseOffer, getSchoolBySlug } from '../../../../lib/api';
import { buildBreadcrumbJsonLd, buildCourseJsonLd } from '../../../../lib/seo';
import { PublicOfferDetails } from './components/PublicOfferDetails';
import { PublicOfferEnrollmentCta } from './components/PublicOfferEnrollmentCta';
import { PublicOfferPriceSummary } from './components/PublicOfferPriceSummary';

export const revalidate = 3600;

interface OfferPageProps {
    params: Promise<{ citySlug: string; slug: string; uuid: string }>;
}

const loadOfferPage = async (slug: string, uuid: string) => {
    const [school, offer] = await Promise.all([
        getSchoolBySlug(slug),
        getPublicCourseOffer(uuid),
    ]);
    if (!school || !offer || offer.schoolUuid !== school.uuid) return null;
    return { school, offer };
};

export async function generateMetadata({
    params,
}: OfferPageProps): Promise<Metadata> {
    const { citySlug, slug, uuid } = await params;
    const data = await loadOfferPage(slug, uuid);
    if (!data || data.school.citySlug !== citySlug) return {};

    const { school, offer } = data;
    return publicPageMetadata({
        title: `${offer.name} - ${school.name}, ${school.city} | cena ${formatMoney(offer.price)}`,
        description: `Kurs prawa jazdy kategorii ${offer.category} w szkole ${school.name} (${school.city}). Cena od ${formatMoney(offer.price)}, ${offer.theoryHours} godz. teorii i ${offer.practiceHours} godz. praktyki. Zapisz się online.`,
        canonical: publicRoutes.courseOffer.format({
            citySlug,
            schoolSlug: slug,
            courseUuid: uuid,
        }),
    });
}

const PublicOfferPage = async ({ params }: OfferPageProps) => {
    const { citySlug, slug, uuid } = await params;
    const data = await loadOfferPage(slug, uuid);
    if (!data) notFound();

    const { school, offer } = data;
    if (school.citySlug !== citySlug) {
        permanentRedirect(
            publicRoutes.courseOffer.format({
                citySlug: school.citySlug,
                schoolSlug: school.slug,
                courseUuid: uuid,
            }),
        );
    }

    const offerPath = publicRoutes.courseOffer.format({
        citySlug: school.citySlug,
        schoolSlug: school.slug,
        courseUuid: uuid,
    });
    const saleBlockedReason = getCourseSaleBlockedReason(offer);
    const isSoldOut = offer.seatsLeft === 0;
    // Where signing up returns them: the panel offer, because that is where
    // the checkout lives. The account is required to enrol (owner's decision of
    // 2026-08-22), so the gate stands at the end of the offer, not before it.
    const enrollmentNextTarget = searchRoutes.course.format({
        courseUuid: uuid,
    });
    const breadcrumbItems = [
        { name: 'Szkoły jazdy', path: '/szkoly-jazdy' },
        {
            name: school.city,
            path: publicRoutes.city.format({ citySlug: school.citySlug }),
        },
        {
            name: school.name,
            path: publicRoutes.school.format({
                citySlug: school.citySlug,
                schoolSlug: school.slug,
            }),
        },
        { name: offer.name, path: offerPath },
    ];

    return (
        <div className="space-y-8">
            {/*
             * Opening one offer is the step where browsing turns into buying,
             * and on the public tree nothing recorded it (L26-FUNNEL-02). The
             * school travels with the step: without it the row lands with no
             * subject and no school can see it in its own funnel.
             */}
            <FunnelStep
                event="OFFER_OPENED"
                stepKey={uuid}
                schoolUuid={school.uuid}
                category={offer.category}
            />

            <Breadcrumbs items={breadcrumbItems} />
            <JsonLd data={buildBreadcrumbJsonLd(breadcrumbItems)} />
            <JsonLd
                data={buildCourseJsonLd({
                    offerName: offer.name,
                    category: offer.category,
                    price: offer.price,
                    schoolName: school.name,
                    city: school.city,
                    path: offerPath,
                })}
            />

            <div className="max-w-2xl space-y-2">
                <h1 className="font-heading text-3xl font-bold tracking-tight">
                    {offer.name}
                </h1>
                <p className="text-muted-foreground">
                    {school.name} · {school.city}
                </p>
            </div>

            <PublicOfferDetails offer={offer} />

            <PublicOfferPriceSummary offer={offer} />

            {/* A full offer, or a school that cannot yet take money, says so
                here and drops the sign-up button (L26-MKT-04, QA-WEB-083).
                Sending somebody to create an account for a course they cannot
                buy is the dead end the demo gate forbids, and it is also the
                worst place to learn that: after signing up, not before. */}
            {saleBlockedReason ? (
                <div className="space-y-4">
                    <div className="border-border bg-muted/40 space-y-1 rounded-lg border p-6">
                        <p className="text-warning-text font-bold">
                            {isSoldOut
                                ? 'Brak wolnych miejsc'
                                : 'Zapisy online chwilowo niedostępne'}
                        </p>
                        <p className="text-muted-foreground text-sm">
                            {isSoldOut
                                ? 'Ten kurs jest w komplecie. Zostaw kontakt, a szkoła odezwie się, gdy miejsce się zwolni.'
                                : saleBlockedReason}
                        </p>
                    </div>
                    <SchoolInquiryCard
                        schoolUuid={school.uuid}
                        schoolName={school.name}
                        categories={school.categories}
                        courseOffer={{ uuid: offer.uuid, name: offer.name }}
                    />
                </div>
            ) : (
                <PublicOfferEnrollmentCta
                    enrollmentNextTarget={enrollmentNextTarget}
                    seatsHint={describeSeatsLeft(offer.seatsLeft)}
                />
            )}
        </div>
    );
};

export default PublicOfferPage;
