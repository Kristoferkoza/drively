import Link from 'next/link';

import { DeactivateEntityButton } from '@/components/entity';
import { createColumn } from '@/components/static-table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

import type { LicenseCategory } from '@/lib/category';
import { getCourseVariantTypeLabel } from '@/lib/course-variants';
import { formatMoney } from '@/lib/formatters/money';
import { schoolRoutes } from '@/lib/routes';

import { getCourseOfferDeactivationCopy } from '../../lib/deactivation-copy';
import { deactivateCourseOffer } from '../lib/actions';
import { formatOfferHoursLabel } from '../lib/offer-hours-label';
import type { CourseOffer } from '../lib/schemas';
import { CourseOfferDialog } from './CourseOfferDialog';

const renderVariant = (variant: CourseOffer['variants'][number]) => (
    <div key={variant.uuid} className="text-sm">
        <span className="font-bold">
            {getCourseVariantTypeLabel(variant.variantType)}
        </span>{' '}
        <span className="text-muted-foreground">
            ({formatMoney(variant.price)})
        </span>
        {variant.isDefault && (
            <span className="text-muted-foreground"> · domyślny</span>
        )}
    </div>
);

interface CourseOfferColumnsParams {
    schoolSlug: string;
    canManagePricing: boolean;
    categories: LicenseCategory[];
}

export const getCourseOfferColumns = ({
    schoolSlug,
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
                <Link
                    href={schoolRoutes.pricingOffer.format({
                        schoolSlug,
                        offerUuid: offer.uuid,
                    })}
                    className="font-bold underline-offset-4 hover:underline"
                >
                    {offer.name || `Kurs kategorii ${offer.category}`}
                </Link>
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
        // The header carries what the two numbers count, so the cell does not
        // have to spell it out twice in a column narrower than the sentence.
        // The card at 360 px takes its field label from here as well.
        header: 'Teoria / praktyka',
        // The header may wrap; the label below must not, and `fit` sizes the column to that
        // label instead of a nowrap header twice as wide.
        headerClassName: 'whitespace-normal',
        cellClassName: 'whitespace-nowrap',
        width: 'fit',
        cell: (offer) => formatOfferHoursLabel(offer),
    }),
    createColumn<CourseOffer>({
        header: 'Warianty',
        cell: (offer) =>
            offer.variants.length > 0 ? (
                <div className="space-y-1">
                    {offer.variants.slice(0, 4).map(renderVariant)}
                    {/* Native disclosure: the rest opens on click with no client state in a table cell. */}
                    {offer.variants.length > 4 && (
                        <details className="space-y-1">
                            <summary className="text-primary-text focus-visible:focus-ring cursor-pointer rounded-md text-xs font-bold">
                                Pokaż jeszcze {offer.variants.length - 4}
                            </summary>
                            {offer.variants.slice(4).map(renderVariant)}
                        </details>
                    )}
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
    createColumn<CourseOffer>({
        header: 'Akcje',
        cell: (offer) => (
            <div className="flex flex-wrap gap-2">
                {/* Variants, price verification and sales settings live on the offer's page. */}
                <Button variant="outline" size="sm" asChild>
                    <Link
                        href={schoolRoutes.pricingOffer.format({
                            schoolSlug,
                            offerUuid: offer.uuid,
                        })}
                    >
                        Warianty i ustawienia
                    </Link>
                </Button>
                {canManagePricing && (
                    <>
                        <CourseOfferDialog
                            schoolSlug={schoolSlug}
                            offer={offer}
                            triggerLabel="Edytuj"
                            categories={categories}
                        />
                        <DeactivateEntityButton
                            action={deactivateCourseOffer}
                            schoolSlug={schoolSlug}
                            entityUuid={offer.uuid}
                            copy={getCourseOfferDeactivationCopy(
                                offer.name || offer.categoryName,
                            )}
                            errorMessage="Nie udało się dezaktywować oferty."
                            disabled={!offer.isActive}
                        />
                    </>
                )}
            </div>
        ),
        width: 'fit',
    }),
];
