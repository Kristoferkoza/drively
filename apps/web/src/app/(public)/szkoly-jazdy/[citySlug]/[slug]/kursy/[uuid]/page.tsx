import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, permanentRedirect } from 'next/navigation';

import { ArrowRightIcon } from 'lucide-react';

import { JsonLd } from '@/components/JsonLd';
import { SchoolInquiryCard } from '@/components/school-profile/inquiry/SchoolInquiryCard';
import { Button } from '@/components/ui/button';

import { createNextPathHref } from '@/lib/auth/next-path';
import { describeSeatsLeft } from '@/lib/course-seats';
import { formatMoney } from '@/lib/formatters/money';
import { FunnelStep } from '@/lib/funnel/FunnelStep';
import { publicRoutes, searchRoutes } from '@/lib/routes';
import { publicPageMetadata } from '@/lib/seo/metadata';

import { getPublicCourseOffer, getSchoolBySlug } from '../../../../lib/api';
import { buildBreadcrumbJsonLd, buildCourseJsonLd } from '../../../../lib/seo';
import { PublicOfferDetails } from './components/PublicOfferDetails';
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
        description: `Kurs prawa jazdy kategorii ${offer.category} w szkole ${school.name} (${school.city}). Cena od ${formatMoney(offer.price)}, ${offer.theoryHours} h teorii i ${offer.practiceHours} h praktyki. Zapisz się online.`,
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
    // Where signing up returns them: the panel offer, because that is where
    // the checkout lives. The account is required to enrol (owner's decision of
    // 2026-08-22), so the gate stands at the end of the offer, not before it.
    const enrollmentNextTarget = searchRoutes.course.format({
        courseUuid: uuid,
    });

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

            <JsonLd
                data={buildBreadcrumbJsonLd([
                    { name: 'Szkoły jazdy', path: '/szkoly-jazdy' },
                    {
                        name: school.city,
                        path: publicRoutes.city.format({
                            citySlug: school.citySlug,
                        }),
                    },
                    {
                        name: school.name,
                        path: publicRoutes.school.format({
                            citySlug: school.citySlug,
                            schoolSlug: school.slug,
                        }),
                    },
                    { name: offer.name, path: offerPath },
                ])}
            />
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

            {/* A full offer says so here and drops the sign-up button
                (L26-MKT-04). Sending somebody to create an account for a course
                they cannot buy is the dead end the demo gate forbids. */}
            {offer.seatsLeft === 0 ? (
                <div className="space-y-4">
                    <div className="border-border bg-muted/40 space-y-1 rounded-lg border p-6">
                        <p className="text-warning-text font-bold">
                            Brak wolnych miejsc
                        </p>
                        <p className="text-muted-foreground text-sm">
                            Ten kurs jest w komplecie. Zostaw kontakt, a szkoła
                            odezwie się, gdy miejsce się zwolni.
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
                <div className="border-border bg-muted/40 flex flex-wrap items-center justify-between gap-4 rounded-lg border p-6">
                    <div className="space-y-1">
                        <p className="font-bold">
                            Chcesz zapisać się na ten kurs?
                        </p>
                        <p className="text-muted-foreground text-sm">
                            {describeSeatsLeft(offer.seatsLeft) ??
                                'Konto pozwala dokończyć zapis, opłacić kurs i prowadzić go w aplikacji.'}
                        </p>
                    </div>

                    {/*
                     * "Zaloguj się, aby się zapisać" was the wrong sentence to
                     * put in front of somebody arriving from a search engine:
                     * they have no account, so the primary button told them
                     * what they could not do. It now names what they get, and
                     * signing in is the small link for people who are back.
                     */}
                    <div className="flex flex-col items-start gap-1">
                        <Button
                            asChild
                            icon={ArrowRightIcon}
                            iconPosition="end"
                        >
                            <Link
                                href={createNextPathHref(
                                    '/rejestracja',
                                    enrollmentNextTarget,
                                )}
                                rel="nofollow"
                            >
                                Zapisz się na kurs
                            </Link>
                        </Button>
                        <Link
                            href={createNextPathHref(
                                '/logowanie',
                                enrollmentNextTarget,
                            )}
                            rel="nofollow"
                            className="text-muted-foreground hover:text-foreground text-xs underline underline-offset-2"
                        >
                            Masz już konto? Zaloguj się
                        </Link>
                    </div>
                </div>
            )}
        </div>
    );
};

export default PublicOfferPage;
