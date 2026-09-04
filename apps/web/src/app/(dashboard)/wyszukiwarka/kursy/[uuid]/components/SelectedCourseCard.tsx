import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import type { LicenseCategoryCode } from '@/lib/category';
import { formatTheoryHoursWithFirstAid } from '@/lib/course-first-aid-hours';
import { describeSeatsLeft } from '@/lib/course-seats';
import { getCourseVariantTypeLabel } from '@/lib/course-variants';
import { formatMoney } from '@/lib/formatters/money';

import type { CourseVariant } from '../lib/schemas';

export const SelectedCourseCard = ({
    category,
    selectedVariant,
    theoryHours,
    firstAidHours,
    practiceHours,
    price,
    seatsLeft,
}: {
    name: string;
    category: LicenseCategoryCode;
    selectedVariant: CourseVariant | null;
    theoryHours: number;
    firstAidHours: number;
    practiceHours: number;
    price: number;
    seatsLeft: number | null;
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
                        {formatTheoryHoursWithFirstAid(
                            theoryHours,
                            firstAidHours,
                        )}{' '}
                        + {practiceHours} godz. praktyki
                    </p>
                    {describeSeatsLeft(seatsLeft) && (
                        <p
                            className={
                                seatsLeft === 0
                                    ? 'text-warning-text text-sm font-bold'
                                    : 'text-muted-foreground text-sm'
                            }
                        >
                            {describeSeatsLeft(seatsLeft)}
                        </p>
                    )}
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
