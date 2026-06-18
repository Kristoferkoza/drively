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

import type { SchoolService } from '../lib/schemas';
import { ServiceDialog } from './ServiceDialog';
import { getServiceColumns } from './columns';

interface ServicesListProps {
    schoolUuid: string;
    services: SchoolService[];
    canManagePricing: boolean;
    categories: LicenseCategory[];
}

export const ServicesList = ({
    schoolUuid,
    services,
    canManagePricing,
    categories,
}: ServicesListProps) => {
    if (services.length === 0) {
        return (
            <EmptyState
                title="Brak usług dodatkowych"
                description="Dodaj jazdy doszkalające, podstawienie auta na egzamin, badania lub inne usługi szkoły."
                variant="card"
                action={
                    canManagePricing ? (
                        <ServiceDialog
                            schoolUuid={schoolUuid}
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
            <CardContent>
                <StaticTable
                    data={services}
                    columns={getServiceColumns({
                        schoolUuid,
                        canManagePricing,
                        categories,
                    })}
                    getRowKey={(service) => service.uuid}
                />
            </CardContent>
        </Card>
    );
};
