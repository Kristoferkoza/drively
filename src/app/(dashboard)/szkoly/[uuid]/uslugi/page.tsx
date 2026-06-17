import Link from 'next/link';

import { ClipboardList, PackagePlus } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';
import { Button } from '@/components/ui/button';

import { getLicenseCategories } from '@/lib/category/api';
import { schoolRoutes } from '@/lib/routes';

import { getSchoolAccessOrNotFound } from '../lib/access';
import { ServiceDialog } from './components/ServiceDialog';
import { ServicesList } from './components/ServicesList';
import { getSchoolServices } from './lib/api';

export default async function ServicesPage({
    params,
}: {
    params: Promise<{ uuid: string }>;
}) {
    const { uuid } = await params;
    const [access, services, categories] = await Promise.all([
        getSchoolAccessOrNotFound(uuid, { requireGroupsAny: ['pricingView'] }),
        getSchoolServices(uuid),
        getLicenseCategories(),
    ]);

    return (
        <div className="space-y-6">
            <DashboardHeader
                title="Usługi dodatkowe"
                description="Zarządzaj katalogiem usług kupowanych osobno albo jako dodatki do kursu."
                icon={PackagePlus}
                iconColor="purple"
                backLinkHref={schoolRoutes.dashboard.format({
                    schoolUuid: uuid,
                })}
                backLinkText="Wróć do strony głównej"
            >
                {access.canViewFinances && (
                    <Button asChild variant="outline" size="sm">
                        <Link
                            href={schoolRoutes.serviceOrders.format({
                                schoolUuid: uuid,
                            })}
                        >
                            <ClipboardList
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                            Zamówienia
                        </Link>
                    </Button>
                )}
                {access.canManagePricing && (
                    <ServiceDialog schoolUuid={uuid} categories={categories} />
                )}
            </DashboardHeader>

            <ServicesList
                schoolUuid={uuid}
                services={services}
                canManagePricing={access.canManagePricing}
                categories={categories}
            />
        </div>
    );
}
