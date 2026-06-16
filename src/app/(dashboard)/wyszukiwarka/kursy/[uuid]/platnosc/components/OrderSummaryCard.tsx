import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';

import type { LicenseCategoryCode } from '@/lib/category';
import { getCourseVariantTypeLabel } from '@/lib/course-variants';
import { formatMoney } from '@/lib/formatters/money';

import {
    getCoursePracticeHours,
    getCoursePrice,
    getCourseTheoryHours,
} from '../../lib/course-variant-selection';
import type { SelectedCourseExtraDetails } from '../../lib/course-extra-selection';
import type { SelectedCourseServiceAddonDetails } from '../../lib/course-service-addon-selection';
import type { CourseVariant, SchoolCourse } from '../../lib/schemas';

interface OrderSummaryCardProps {
    course: SchoolCourse;
    category: LicenseCategoryCode;
    selectedExtras: SelectedCourseExtraDetails[];
    selectedServiceAddons: SelectedCourseServiceAddonDetails[];
    selectedInstructorName: string | null;
    selectedVariant: CourseVariant | null;
    totalPrice: number;
}

export const OrderSummaryCard = ({
    course,
    category,
    selectedExtras,
    selectedServiceAddons,
    selectedInstructorName,
    selectedVariant,
    totalPrice,
}: OrderSummaryCardProps) => {
    const coursePrice = getCoursePrice(course, selectedVariant);
    const theoryHours = getCourseTheoryHours(course, selectedVariant);
    const practiceHours = getCoursePracticeHours(course, selectedVariant);

    return (
        <Card>
            <CardHeader>
                <CardTitle>Szczegóły zapisu</CardTitle>
            </CardHeader>

            <CardContent className="space-y-4">
                <div className="flex items-start justify-between gap-4">
                    <div>
                        <strong>{course.name}</strong>
                        <p className="text-muted-foreground text-sm">
                            {theoryHours}h teorii + {practiceHours}h praktyki
                        </p>
                    </div>

                    <Badge variant="secondary" className="shrink-0">
                        Kat. {category}
                    </Badge>
                </div>

                <Separator />

                <div className="space-y-2">
                    <div className="flex justify-between gap-4 text-sm">
                        <span className="text-muted-foreground">
                            Kurs (kat. {category})
                        </span>
                        <b className="whitespace-nowrap">
                            {formatMoney(coursePrice)}
                        </b>
                    </div>

                    {selectedVariant && (
                        <p className="text-muted-foreground text-sm">
                            Wariant:{' '}
                            {getCourseVariantTypeLabel(
                                selectedVariant.variantType,
                            )}
                        </p>
                    )}

                    {selectedExtras.map(({ extra, quantity, totalPrice }) => (
                        <div
                            key={extra.uuid}
                            className="flex justify-between gap-4 text-sm"
                        >
                            <span className="text-muted-foreground">
                                {extra.name}
                                {quantity > 1
                                    ? ` x ${quantity} ${extra.unitLabel}`
                                    : ''}
                            </span>
                            <b className="whitespace-nowrap">
                                +{formatMoney(totalPrice)}
                            </b>
                        </div>
                    ))}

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
                                <b className="whitespace-nowrap">
                                    +{formatMoney(totalPrice)}
                                </b>
                            </div>
                        ),
                    )}

                    {selectedInstructorName ? (
                        <div className="flex justify-between gap-4 text-sm">
                            <span className="text-muted-foreground">
                                Instruktor: {selectedInstructorName}
                            </span>
                            <span className="text-green-600">Wybrany</span>
                        </div>
                    ) : (
                        <div className="flex justify-between gap-4 text-sm">
                            <span className="text-muted-foreground">
                                Instruktor
                            </span>
                            <span className="text-muted-foreground">
                                Przydzieli szkoła
                            </span>
                        </div>
                    )}
                </div>

                <Separator />

                <div className="flex items-end justify-between gap-4">
                    <strong>Wartość zapisu</strong>
                    <p className="text-primary text-2xl font-bold">
                        {formatMoney(totalPrice)}
                    </p>
                </div>
            </CardContent>
        </Card>
    );
};
