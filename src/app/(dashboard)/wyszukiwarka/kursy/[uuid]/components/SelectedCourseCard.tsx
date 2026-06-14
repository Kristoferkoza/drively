import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import type { LicenseCategoryCode } from '@/lib/category';
import { getCourseVariantTypeLabel } from '@/lib/course-variants';
import { formatMoney } from '@/lib/formatters/money';

import type { CourseVariant } from '../lib/schemas';

export const SelectedCourseCard = ({
    category,
    selectedVariant,
    theoryHours,
    practiceHours,
    price,
}: {
    name: string;
    category: LicenseCategoryCode;
    selectedVariant: CourseVariant | null;
    theoryHours: number;
    practiceHours: number;
    price: number;
}) => (
    <Card>
        <CardHeader>
            <div className="flex items-center justify-between gap-3">
                <CardTitle>Wybrany kurs</CardTitle>
                <Badge variant="secondary">Kat. {category}</Badge>
            </div>
        </CardHeader>

        <CardContent className="space-y-3">
            <div className="flex items-start justify-between gap-4">
                <div className="space-y-1">
                    {selectedVariant && (
                        <div className="flex flex-wrap items-center gap-2">
                            <strong>{selectedVariant.name}</strong>
                            <Badge showIcon={false}>
                                {getCourseVariantTypeLabel(
                                    selectedVariant.variantType,
                                )}
                            </Badge>
                        </div>
                    )}
                    <p className="text-muted-foreground text-sm">
                        {theoryHours}h teorii + {practiceHours}h praktyki
                    </p>
                </div>
                <p className="text-xl font-bold">{formatMoney(price)}</p>
            </div>

            {selectedVariant?.description && (
                <p className="text-muted-foreground text-sm">
                    {selectedVariant.description}
                </p>
            )}
        </CardContent>
    </Card>
);
