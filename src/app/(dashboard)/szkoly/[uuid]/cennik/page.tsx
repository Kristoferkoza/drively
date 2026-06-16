import Link from 'next/link';

import { BookOpen, PackagePlus } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';
import { Button } from '@/components/ui/button';

import { getLicenseCategories } from '@/lib/category/api';
import { schoolRoutes } from '@/lib/routes';

import { getSchoolAccessOrNotFound } from '../lib/access';
import { CourseOfferDialog } from './components/CourseOfferDialog';
import { CourseOffersList } from './components/CourseOffersList';
import { getSchoolCourseOffers } from './lib/api';

export default async function PricingPage({
    params,
}: {
    params: Promise<{ uuid: string }>;
}) {
    const { uuid } = await params;
    const [{ canManagePricing }, offers, categories] = await Promise.all([
        getSchoolAccessOrNotFound(uuid, { requireGroupsAny: ['pricingView'] }),
        getSchoolCourseOffers(uuid),
        getLicenseCategories(),
    ]);

    return (
        <div className="space-y-6">
            <DashboardHeader
                title="Cennik"
                icon={BookOpen}
                backLinkHref={schoolRoutes.dashboard.format({
                    schoolUuid: uuid,
                })}
                backLinkText="Wróć do strony głównej"
            >
                <div className="flex flex-wrap gap-2">
                    <Button asChild size="sm" variant="outline">
                        <Link
                            href={schoolRoutes.services.format({
                                schoolUuid: uuid,
                            })}
                        >
                            <PackagePlus
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                            Usługi dodatkowe
                        </Link>
                    </Button>
                    {canManagePricing && (
                        <CourseOfferDialog
                            schoolUuid={uuid}
                            triggerLabel="Nowa oferta"
                            categories={categories}
                        />
                    )}
                </div>
            </DashboardHeader>

            <CourseOffersList
                schoolUuid={uuid}
                offers={offers}
                canManagePricing={canManagePricing}
                categories={categories}
            />
        </div>
    );
}
