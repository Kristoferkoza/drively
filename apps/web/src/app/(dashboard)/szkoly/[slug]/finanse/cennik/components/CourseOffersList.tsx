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
    getCourseOffersEmptyDescription,
    getPricingReadOnlyNotice,
} from '../../../shared/lib/empty-states';
import type { CourseOffer } from '../lib/schemas';
import { CourseOfferDialog } from './CourseOfferDialog';
import { getCourseOfferColumns } from './columns';

interface CourseOffersListProps {
    schoolSlug: string;
    offers: CourseOffer[];
    canManagePricing: boolean;
    categories: LicenseCategory[];
}

export const CourseOffersList = ({
    schoolSlug,
    offers,
    canManagePricing,
    categories,
}: CourseOffersListProps) => {
    if (offers.length === 0) {
        return (
            <EmptyState
                title="Brak ofert kursów"
                description={getCourseOffersEmptyDescription(canManagePricing)}
                variant="card"
                action={
                    canManagePricing ? (
                        <CourseOfferDialog
                            schoolSlug={schoolSlug}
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
            <CardContent className="space-y-4">
                <ReadOnlyNotice
                    notice={getPricingReadOnlyNotice(canManagePricing)}
                />
                <StaticTable
                    data={offers}
                    columns={getCourseOfferColumns({
                        schoolSlug,
                        canManagePricing,
                        categories,
                    })}
                    getRowKey={(offer) => offer.uuid}
                />
            </CardContent>
        </Card>
    );
};
