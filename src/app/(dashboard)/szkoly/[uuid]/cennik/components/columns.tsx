import { createColumn } from '@/components/static-table';
import { Badge } from '@/components/ui/badge';

import type { LicenseCategory } from '@/lib/category';
import { getCourseVariantTypeLabel } from '@/lib/course-variants';
import { formatMoney } from '@/lib/formatters/money';

import type { CourseOffer } from '../lib/schemas';
import { CourseOfferDialog } from './CourseOfferDialog';
import { DeactivateCourseOfferButton } from './DeactivateCourseOfferButton';

interface CourseOfferColumnsParams {
    schoolUuid: string;
    canManagePricing: boolean;
    categories: LicenseCategory[];
}

export const getCourseOfferColumns = ({
    schoolUuid,
    canManagePricing,
    categories,
}: CourseOfferColumnsParams) => [
    createColumn<CourseOffer>({
        header: 'Kategoria',
        cell: (offer) => <span className="font-bold">{offer.category}</span>,
        width: 'fit',
    }),
    createColumn<CourseOffer>({
        header: 'Nazwa',
        cell: (offer) => (
            <div>
                <div className="font-bold">
                    {offer.name || `Kurs kategorii ${offer.category}`}
                </div>
                <div className="text-muted-foreground text-xs">
                    {offer.installmentsAvailable
                        ? 'Raty dostępne'
                        : 'Płatność jednorazowa'}
                </div>
            </div>
        ),
    }),
    createColumn<CourseOffer, number>({
        accessorKey: 'basePrice',
        header: 'Cena bazowa',
        cell: (_offer, price) => formatMoney(price),
    }),
    createColumn<CourseOffer>({
        header: 'Godziny',
        cell: (offer) =>
            `${offer.theoryHours}h teorii · ${offer.practiceHours}h praktyki`,
    }),
    createColumn<CourseOffer>({
        header: 'Warianty',
        cell: (offer) =>
            offer.variants.length > 0 ? (
                <div className="space-y-1">
                    {offer.variants.slice(0, 4).map((variant) => (
                        <div key={variant.uuid} className="text-sm">
                            <span className="font-bold">
                                {getCourseVariantTypeLabel(variant.variantType)}
                            </span>{' '}
                            <span className="text-muted-foreground">
                                ({formatMoney(variant.price)})
                            </span>
                            {variant.isDefault && (
                                <span className="text-muted-foreground">
                                    {' '}
                                    · domyślny
                                </span>
                            )}
                        </div>
                    ))}
                    {offer.variants.length > 4 && (
                        <div className="text-muted-foreground text-xs">
                            +{offer.variants.length - 4} więcej
                        </div>
                    )}
                </div>
            ) : (
                <span className="text-muted-foreground">Brak</span>
            ),
    }),
    createColumn<CourseOffer>({
        header: 'Dodatki',
        cell: (offer) =>
            offer.extras.length > 0 ? (
                <div className="space-y-1">
                    {offer.extras.map((extra) => (
                        <div key={extra.uuid} className="text-sm">
                            {extra.name}{' '}
                            <span className="text-muted-foreground">
                                ({formatMoney(extra.price)} / {extra.unitLabel},{' '}
                                max {extra.maxQuantity})
                            </span>
                        </div>
                    ))}
                </div>
            ) : (
                <span className="text-muted-foreground">Brak</span>
            ),
    }),
    createColumn<CourseOffer>({
        header: 'Status',
        cell: (offer) => (
            <div className="flex flex-wrap gap-1">
                <Badge variant={offer.isActive ? 'success' : 'default'}>
                    {offer.isActive ? 'Aktywna' : 'Nieaktywna'}
                </Badge>
                <Badge
                    variant={offer.acceptsEnrollments ? 'pending' : 'default'}
                >
                    {offer.acceptsEnrollments ? 'Zapisy' : 'Bez zapisów'}
                </Badge>
            </div>
        ),
    }),
    ...(canManagePricing
        ? [
              createColumn<CourseOffer>({
                  header: 'Akcje',
                  cell: (offer) => (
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
                  ),
                  width: 'fit',
              }),
          ]
        : []),
];
