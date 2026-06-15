import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';

import type { LicenseCategoryCode } from '@/lib/category';
import { formatMoney } from '@/lib/formatters/money';

import { getCourseVariantTypeLabel } from '@/lib/course-variants';

import type { SelectedCourseExtraDetails } from '../lib/course-extra-selection';
import type { CourseVariant } from '../lib/schemas';

export const EnrollmentSummaryCard = ({
    courseName,
    category,
    basePrice,
    selectedVariant,
    selectedExtras,
    totalPrice,
}: {
    courseName: string;
    category: LicenseCategoryCode;
    basePrice: number;
    selectedVariant: CourseVariant | null;
    selectedExtras: SelectedCourseExtraDetails[];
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
                    <div className="flex justify-between gap-4 text-sm">
                        <span className="text-muted-foreground">
                            Wariant: {selectedVariant.name}
                        </span>
                        <span className="text-muted-foreground whitespace-nowrap">
                            {getCourseVariantTypeLabel(
                                selectedVariant.variantType,
                            )}
                        </span>
                    </div>
                )}

                {selectedExtras.map(({ extra, quantity, totalPrice }) => (
                    <div
                        key={extra.uuid}
                        className="flex justify-between gap-4 text-sm"
                    >
                        <span className="text-muted-foreground">
                            {extra.name}
                            {quantity > 1 ? ` x ${quantity} ${extra.unitLabel}` : ''}
                        </span>
                        <span className="whitespace-nowrap">
                            +{formatMoney(totalPrice)}
                        </span>
                    </div>
                ))}
            </div>

            <Separator className="my-3" />

            <div className="flex items-end justify-between gap-4">
                <p className="text-muted-foreground text-sm">Do zapłaty</p>
                <p className="text-primary text-2xl font-bold">
                    {formatMoney(totalPrice)}
                </p>
            </div>
        </CardContent>
    </Card>
);
