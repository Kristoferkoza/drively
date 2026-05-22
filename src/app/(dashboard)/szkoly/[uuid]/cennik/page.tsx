import { notFound } from 'next/navigation';

import { BookOpen } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';

import { getWorkSchoolDetails } from '../lib/api';
import { CourseOfferDialog } from './components/CourseOfferDialog';
import { CourseOffersList } from './components/CourseOffersList';
import { getSchoolCourseOffers } from './lib/service';

export default async function PricingPage({
    params,
}: {
    params: Promise<{ uuid: string }>;
}) {
    const { uuid } = await params;
    const [schoolDetails, offers] = await Promise.all([
        getWorkSchoolDetails(uuid),
        getSchoolCourseOffers(uuid),
    ]);

    if (!schoolDetails) notFound();

    const canViewPricing =
        schoolDetails.permissions.canViewPricing ||
        schoolDetails.permissions.canManagePricing ||
        schoolDetails.permissions.canManageCourseCatalog;
    const canManagePricing =
        schoolDetails.permissions.canManagePricing ||
        schoolDetails.permissions.canManageCourseCatalog;

    if (!canViewPricing) notFound();

    return (
        <div className="space-y-6">
            <DashboardHeader
                title="Cennik"
                icon={BookOpen}
                backLinkHref={`/szkoly/${uuid}`}
                backLinkText="Wróć do strony głównej"
            >
                {canManagePricing && (
                    <CourseOfferDialog
                        schoolUuid={uuid}
                        triggerLabel="Nowa oferta"
                    />
                )}
            </DashboardHeader>

            <CourseOffersList
                schoolUuid={uuid}
                offers={offers}
                canManagePricing={canManagePricing}
            />
        </div>
    );
}
