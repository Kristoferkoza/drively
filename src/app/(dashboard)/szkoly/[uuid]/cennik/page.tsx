import { BookOpen } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';

import { getSchoolAccessOrNotFound } from '../lib/access';
import { CourseOfferDialog } from './components/CourseOfferDialog';
import { CourseOffersList } from './components/CourseOffersList';
import { getSchoolCourseOffers } from './lib/service';

export default async function PricingPage({
    params,
}: {
    params: Promise<{ uuid: string }>;
}) {
    const { uuid } = await params;
    const [{ canManagePricing }, offers] = await Promise.all([
        getSchoolAccessOrNotFound(uuid, { requireGroupsAny: ['pricingView'] }),
        getSchoolCourseOffers(uuid),
    ]);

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
