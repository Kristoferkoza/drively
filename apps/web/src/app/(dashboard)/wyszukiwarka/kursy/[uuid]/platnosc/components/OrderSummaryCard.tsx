import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';

import type { LicenseCategoryCode } from '@/lib/category';
import { formatTheoryHoursWithFirstAid } from '@/lib/course-first-aid-hours';
import { getCourseVariantTypeLabel } from '@/lib/course-variants';
import { formatMoney } from '@/lib/formatters/money';

import type { SelectedCourseServiceAddonDetails } from '../../lib/course-service-addon-selection';
import { formatCourseTheoryPriceDelta } from '../../lib/course-theory-selection';
import {
    getCoursePracticeHours,
    getCoursePrice,
    getCourseTheoryHours,
} from '../../lib/course-variant-selection';
import type {
    CourseTheoryOption,
    CourseVariant,
    SchoolCourse,
} from '../../lib/schemas';

interface OrderSummaryCardProps {
    course: SchoolCourse;
    category: LicenseCategoryCode;
    selectedServiceAddons: SelectedCourseServiceAddonDetails[];
    selectedInstructorName: string | null;
    selectedVariant: CourseVariant | null;
    selectedTheoryOption: CourseTheoryOption;
    totalPrice: number;
}

export const OrderSummaryCard = ({
    course,
    category,
    selectedServiceAddons,
    selectedInstructorName,
    selectedVariant,
    selectedTheoryOption,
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
                            {formatTheoryHoursWithFirstAid(
                                theoryHours,
                                course.firstAidHours,
                            )}{' '}
                            + {practiceHours} godz. praktyki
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

                    <div className="flex justify-between gap-4 text-sm">
                        <span className="text-muted-foreground">
                            {selectedTheoryOption.name}
                        </span>
                        <b
                            className={
                                selectedTheoryOption.priceDelta === 0
                                    ? 'text-success-text whitespace-nowrap'
                                    : 'whitespace-nowrap'
                            }
                        >
                            {formatCourseTheoryPriceDelta(
                                selectedTheoryOption.priceDelta,
                            )}
                        </b>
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
                                <b
                                    className={
                                        totalPrice === 0
                                            ? 'text-success-text whitespace-nowrap'
                                            : 'whitespace-nowrap'
                                    }
                                >
                                    {totalPrice === 0
                                        ? 'darmowe'
                                        : `+${formatMoney(totalPrice)}`}
                                </b>
                            </div>
                        ),
                    )}

                    {selectedInstructorName ? (
                        <div className="flex justify-between gap-4 text-sm">
                            <span className="text-muted-foreground">
                                Instruktor: {selectedInstructorName}
                            </span>
                            <span className="text-success-text">Wybrany</span>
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
                    <p className="text-primary-text text-2xl font-bold">
                        {formatMoney(totalPrice)}
                    </p>
                </div>
            </CardContent>
        </Card>
    );
};
