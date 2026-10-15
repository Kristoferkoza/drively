import { ShoppingBag } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import { StaticTable } from '@/components/static-table';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

import type { LicenseCategory } from '@/lib/category';

import { ReadOnlyNotice } from '../../../shared/components/ReadOnlyNotice';
import {
    getPricingReadOnlyNotice,
    getServicesEmptyDescription,
} from '../../../shared/lib/empty-states';
import type { SchoolService } from '../lib/schemas';
import { ServiceDialog } from './ServiceDialog';
import { getServiceColumns } from './columns';

interface ServicesListProps {
    schoolSlug: string;
    services: SchoolService[];
    canManagePricing: boolean;
    categories: LicenseCategory[];
}

export const ServicesList = ({
    schoolSlug,
    services,
    canManagePricing,
    categories,
}: ServicesListProps) => {
    if (services.length === 0) {
        return (
            <EmptyState
                icon={ShoppingBag}
                title="Brak usług dodatkowych"
                description={getServicesEmptyDescription(canManagePricing)}
                variant="card"
                action={
                    canManagePricing ? (
                        <ServiceDialog
                            schoolSlug={schoolSlug}
                            triggerLabel="Dodaj usługę"
                            categories={categories}
                        />
                    ) : null
                }
            />
        );
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle>Usługi dodatkowe</CardTitle>
                <CardDescription>
                    Zarządzaj katalogiem usług kupowanych osobno albo jako
                    dodatki do kursów.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                <ReadOnlyNotice
                    notice={getPricingReadOnlyNotice(canManagePricing)}
                />
                <StaticTable
                    data={services}
                    columns={getServiceColumns({
                        schoolSlug,
                        canManagePricing,
                        categories,
                    })}
                    getRowKey={(service) => service.uuid}
                />
            </CardContent>
        </Card>
    );
};
