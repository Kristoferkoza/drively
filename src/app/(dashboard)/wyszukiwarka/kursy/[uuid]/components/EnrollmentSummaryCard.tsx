import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';

import type { LicenseCategoryCode } from '@/lib/category';
import { formatPrice } from '@/utils/price';

import type { CourseExtra } from '../lib/schemas';

export const EnrollmentSummaryCard = ({
    courseName,
    category,
    basePrice,
    selectedExtras,
    totalPrice,
}: {
    courseName: string;
    category: LicenseCategoryCode;
    basePrice: number;
    selectedExtras: CourseExtra[];
    totalPrice: number;
}) => (
    <Card className="border-primary/40">
        <CardHeader>
            <CardTitle>Podsumowanie</CardTitle>
        </CardHeader>

        <CardContent>
            <div className="space-y-2">
                <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">
                        {courseName} (kat. {category})
                    </span>
                    <span>{formatPrice(basePrice)} zł</span>
                </div>

                {selectedExtras.map((extra) => (
                    <div
                        key={extra.uuid}
                        className="flex justify-between text-sm"
                    >
                        <span className="text-muted-foreground">
                            {extra.name}
                        </span>
                        <span className="whitespace-nowrap">
                            +{formatPrice(extra.price)} zł
                        </span>
                    </div>
                ))}
            </div>

            <Separator className="my-3" />

            <div className="flex items-end justify-between gap-4">
                <p className="text-muted-foreground text-sm">Do zapłaty</p>
                <p className="text-primary text-2xl font-bold">
                    {formatPrice(totalPrice)} zł
                </p>
            </div>
        </CardContent>
    </Card>
);
