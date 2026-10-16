import Link from 'next/link';
import { notFound } from 'next/navigation';

import { ArrowLeft } from 'lucide-react';

import { Heading } from '@/components/Heading';
import { Button } from '@/components/ui/button';

import { formatMoney } from '@/lib/formatters/money';
import { schoolRoutes } from '@/lib/routes';
import { privatePageMetadata } from '@/lib/seo/metadata';

import {
    getSchoolAccessOrForbidden,
    isSchoolAreaDenied,
} from '../../../lib/access';
import { ReadOnlyNotice } from '../../../shared/components/ReadOnlyNotice';
import { SchoolAreaForbidden } from '../../../shared/components/SchoolAreaForbidden';
import { getPricingReadOnlyNotice } from '../../../shared/lib/empty-states';
import { CourseOfferFlagsForm } from '../components/CourseOfferFlagsForm';
import { CourseOfferVariantsSection } from '../components/CourseOfferVariantsSection';
import { CourseOfferVerificationForm } from '../components/CourseOfferVerificationForm';
import {
    getCourseOfferFlagsFormValues,
    getCourseOfferVerificationFormValues,
} from '../components/course-offer-defaults';
import { getSchoolCourseOffer } from '../lib/api';

export const metadata = privatePageMetadata(
    'Oferta kursu',
    'Warianty, weryfikacja ceny i ustawienia sprzedaży jednej oferty kursu.',
);

const CourseOfferPage = async ({
    params,
}: {
    params: Promise<{ slug: string; offerUuid: string }>;
}) => {
    const { slug, offerUuid } = await params;
    const access = await getSchoolAccessOrForbidden(slug, {
        requireCapabilitiesAny: ['pricing:view'],
    });
    if (isSchoolAreaDenied(access)) {
        return (
            <SchoolAreaForbidden
                titleAs="h2"
                schoolSlug={slug}
                denied={access.requirement}
            />
        );
    }

    const offer = await getSchoolCourseOffer(slug, offerUuid);
    if (!offer) notFound();

    const { canManagePricing } = access;

    return (
        <div className="space-y-6">
            <div className="space-y-3">
                <Button variant="ghost" size="sm" asChild icon={ArrowLeft}>
                    <Link
                        href={schoolRoutes.pricing.format({ schoolSlug: slug })}
                    >
                        Wróć do cennika
                    </Link>
                </Button>

                <div className="space-y-1">
                    <Heading level={2}>
                        {offer.name || `Kurs kategorii ${offer.category}`}
                    </Heading>
                    <p className="text-muted-foreground text-sm">
                        Kategoria {offer.category} ·{' '}
                        {formatMoney(offer.basePrice)} · teoria{' '}
                        {offer.theoryHours} godz., praktyka{' '}
                        {offer.practiceHours} godz.
                    </p>
                </div>
            </div>

            <ReadOnlyNotice
                notice={getPricingReadOnlyNotice(canManagePricing)}
            />

            <CourseOfferFlagsForm
                defaultFormValues={getCourseOfferFlagsFormValues(slug, offer)}
                canEdit={canManagePricing}
            />
            <CourseOfferVariantsSection
                schoolSlug={slug}
                offer={offer}
                canEdit={canManagePricing}
            />
            <CourseOfferVerificationForm
                defaultFormValues={getCourseOfferVerificationFormValues(
                    slug,
                    offer,
                )}
                canEdit={canManagePricing}
                updatedAt={offer.updatedAt}
            />
        </div>
    );
};

export default CourseOfferPage;
