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

import type { CourseOffer } from '../lib/schemas';
import { CourseOfferDialog } from './CourseOfferDialog';
import { getCourseOfferColumns } from './columns';

interface CourseOffersListProps {
    schoolUuid: string;
    offers: CourseOffer[];
    canManagePricing: boolean;
    categories: LicenseCategory[];
}

export const CourseOffersList = ({
    schoolUuid,
    offers,
    canManagePricing,
    categories,
}: CourseOffersListProps) => {
    if (offers.length === 0) {
        return (
            <EmptyState
                title="Brak ofert kursów"
                description="Dodaj pierwszą ofertę, żeby kursanci mogli zobaczyć cennik w publicznej wyszukiwarce."
                variant="card"
                action={
                    canManagePricing ? (
                        <CourseOfferDialog
                            schoolUuid={schoolUuid}
                            triggerLabel="Dodaj ofertę"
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
                <CardTitle>Oferty kursów</CardTitle>
                <CardDescription>
                    Zarządzaj cenami, wariantami, dostępnością zapisów i
                    dodatkami kursów.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <StaticTable
                    data={offers}
                    columns={getCourseOfferColumns({
                        schoolUuid,
                        canManagePricing,
                        categories,
                    })}
                    getRowKey={(offer) => offer.uuid}
                />
            </CardContent>
        </Card>
    );
};
