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
            <Card>
                <CardHeader>
                    <CardTitle>Brak ofert kursów</CardTitle>
                    <CardDescription>
                        Dodaj pierwszą ofertę, żeby kursanci mogli zobaczyć
                        cennik w publicznej wyszukiwarce.
                    </CardDescription>
                </CardHeader>
                {canManagePricing && (
                    <CardContent>
                        <CourseOfferDialog
                            schoolUuid={schoolUuid}
                            triggerLabel="Dodaj ofertę"
                            categories={categories}
                        />
                    </CardContent>
                )}
            </Card>
        );
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle>Oferty kursów</CardTitle>
                <CardDescription>
                    Zarządzaj cenami, dostępnością zapisów i dodatkami kursów.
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
