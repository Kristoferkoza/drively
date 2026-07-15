import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';

import type { LicenseCategoryCode } from '@/lib/category';
import { getCourseVariantTypeLabel } from '@/lib/course-variants';
import { formatMoney } from '@/lib/formatters/money';

import type { SelectedCourseServiceAddonDetails } from '../lib/course-service-addon-selection';
import { formatCourseTheoryPriceDelta } from '../lib/course-theory-selection';
import type { CourseTheoryOption, CourseVariant } from '../lib/schemas';

export const EnrollmentSummaryCard = ({
    courseName,
    category,
    basePrice,
    selectedVariant,
    selectedServiceAddons,
    selectedTheoryOption,
    totalPrice,
}: {
    courseName: string;
    category: LicenseCategoryCode;
    basePrice: number;
    selectedVariant: CourseVariant | null;
    selectedServiceAddons: SelectedCourseServiceAddonDetails[];
    selectedTheoryOption: CourseTheoryOption;
    totalPrice: number;
}) => (
    <Card className="border-primary/40">
        <CardHeader>
            <CardTitle>Podsumowanie</CardTitle>
        </CardHeader>

        <CardContent>
            <div className="space-y-2">
                <div className="flex justify-between gap-4 text-sm">
                    <span className="text-muted-foreground">
                        {courseName} (kat. {category})
                    </span>
                    <span className="whitespace-nowrap">
                        {formatMoney(basePrice)}
                    </span>
                </div>

                {selectedVariant && (
                    <p className="text-muted-foreground text-sm">
                        Wariant:{' '}
                        {getCourseVariantTypeLabel(selectedVariant.variantType)}
                    </p>
                )}

                <div className="flex justify-between gap-4 text-sm">
                    <span className="text-muted-foreground">
                        {selectedTheoryOption.name}
                    </span>
                    <span
                        className={
                            selectedTheoryOption.priceDelta === 0
                                ? 'text-success-text whitespace-nowrap'
                                : 'whitespace-nowrap'
                        }
                    >
                        {formatCourseTheoryPriceDelta(
                            selectedTheoryOption.priceDelta,
                        )}
                    </span>
                </div>

                {selectedServiceAddons.map(
                    ({ addon, quantity, totalPrice }) => (
                        <div
                            key={addon.uuid}
                            className="flex justify-between gap-4 text-sm"
                        >
                            <span className="text-muted-foreground">
                                {addon.name}
                                {quantity > 1
                                    ? ` x ${quantity} ${addon.unitLabel}`
                                    : ''}
                            </span>
                            <span
                                className={
                                    totalPrice === 0
                                        ? 'text-success-text whitespace-nowrap'
                                        : 'whitespace-nowrap'
                                }
                            >
                                {totalPrice === 0
                                    ? 'darmowe'
                                    : `+${formatMoney(totalPrice)}`}
                            </span>
                        </div>
                    ),
                )}
            </div>

            <Separator className="my-3" />

            <div className="flex items-end justify-between gap-4">
                <p className="text-muted-foreground text-sm">Do zapłaty</p>
                <p className="text-primary-text text-2xl font-bold">
                    {formatMoney(totalPrice)}
                </p>
            </div>
        </CardContent>
    </Card>
);
