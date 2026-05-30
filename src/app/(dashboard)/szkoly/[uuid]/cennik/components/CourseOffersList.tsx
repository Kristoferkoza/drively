import { Badge } from '@/components/ui/badge';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';

import type { LicenseCategory } from '@/lib/category';
import { formatPriceWithCurrency } from '@/utils/price';

import type { CourseOffer } from '../lib/schemas';
import { CourseOfferDialog } from './CourseOfferDialog';
import { DeactivateCourseOfferButton } from './DeactivateCourseOfferButton';

interface CourseOffersListProps {
    schoolUuid: string;
    offers: CourseOffer[];
    canManagePricing: boolean;
    categories: LicenseCategory[];
}

const formatPrice = (price: number) => formatPriceWithCurrency(price);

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
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Kategoria</TableHead>
                            <TableHead>Nazwa</TableHead>
                            <TableHead>Cena</TableHead>
                            <TableHead>Godziny</TableHead>
                            <TableHead>Dodatki</TableHead>
                            <TableHead>Status</TableHead>
                            {canManagePricing && <TableHead>Akcje</TableHead>}
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {offers.map((offer) => (
                            <TableRow key={offer.uuid}>
                                <TableCell className="font-bold">
                                    {offer.category}
                                </TableCell>
                                <TableCell>
                                    <div className="font-bold">
                                        {offer.name ||
                                            `Kurs kategorii ${offer.category}`}
                                    </div>
                                    <div className="text-muted-foreground text-xs">
                                        {offer.installmentsAvailable
                                            ? 'Raty dostępne'
                                            : 'Płatność jednorazowa'}
                                    </div>
                                </TableCell>
                                <TableCell>
                                    {formatPrice(offer.basePrice)}
                                </TableCell>
                                <TableCell>
                                    {offer.theoryHours}h teorii ·{' '}
                                    {offer.practiceHours}h praktyki
                                </TableCell>
                                <TableCell>
                                    {offer.extras.length > 0 ? (
                                        <div className="space-y-1">
                                            {offer.extras.map((extra) => (
                                                <div
                                                    key={extra.uuid}
                                                    className="text-sm"
                                                >
                                                    {extra.name}{' '}
                                                    <span className="text-muted-foreground">
                                                        (
                                                        {formatPrice(
                                                            extra.price,
                                                        )}
                                                        )
                                                    </span>
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <span className="text-muted-foreground">
                                            Brak
                                        </span>
                                    )}
                                </TableCell>
                                <TableCell>
                                    <div className="flex flex-wrap gap-1">
                                        <Badge
                                            variant={
                                                offer.isActive
                                                    ? 'success'
                                                    : 'default'
                                            }
                                        >
                                            {offer.isActive
                                                ? 'Aktywna'
                                                : 'Nieaktywna'}
                                        </Badge>
                                        <Badge
                                            variant={
                                                offer.acceptsEnrollments
                                                    ? 'pending'
                                                    : 'default'
                                            }
                                        >
                                            {offer.acceptsEnrollments
                                                ? 'Zapisy'
                                                : 'Bez zapisów'}
                                        </Badge>
                                    </div>
                                </TableCell>
                                {canManagePricing && (
                                    <TableCell>
                                        <div className="flex flex-wrap gap-2">
                                            <CourseOfferDialog
                                                schoolUuid={schoolUuid}
                                                offer={offer}
                                                triggerLabel="Edytuj"
                                                categories={categories}
                                            />
                                            <DeactivateCourseOfferButton
                                                schoolUuid={schoolUuid}
                                                offerUuid={offer.uuid}
                                                disabled={!offer.isActive}
                                            />
                                        </div>
                                    </TableCell>
                                )}
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </CardContent>
        </Card>
    );
};
