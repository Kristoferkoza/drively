import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';

import type { LicenseCategoryCode } from '@/lib/category';
import { formatPrice } from '@/utils/price';

import type { CourseExtra, SchoolCourse } from '../../lib/schemas';

interface OrderSummaryCardProps {
    course: SchoolCourse;
    category: LicenseCategoryCode;
    selectedExtras: CourseExtra[];
    selectedInstructorName: string | null;
    totalPrice: number;
}

export const OrderSummaryCard = ({
    course,
    category,
    selectedExtras,
    selectedInstructorName,
    totalPrice,
}: OrderSummaryCardProps) => (
    <Card>
        <CardHeader>
            <CardTitle>Szczegóły zamówienia</CardTitle>
        </CardHeader>

        <CardContent className="space-y-4">
            <div className="flex items-start justify-between gap-4">
                <div>
                    <strong>{course.name}</strong>
                    <p className="text-muted-foreground text-sm">
                        {course.theoryHours}h teorii + {course.practiceHours}h
                        praktyki
                    </p>
                </div>

                <Badge variant="secondary" className="shrink-0">
                    Kat. {category}
                </Badge>
            </div>

            <Separator />

            <div className="space-y-2">
                <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">
                        Kurs (kat. {category})
                    </span>
                    <b>{formatPrice(course.price)} zł</b>
                </div>

                {selectedExtras.map((extra) => (
                    <div
                        key={extra.uuid}
                        className="flex justify-between text-sm"
                    >
                        <span className="text-muted-foreground">
                            {extra.name}
                        </span>
                        <b>+{formatPrice(extra.price)} zł</b>
                    </div>
                ))}

                {selectedInstructorName ? (
                    <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">
                            Instruktor: {selectedInstructorName}
                        </span>
                        <span className="text-green-600">Wybrany</span>
                    </div>
                ) : (
                    <div className="flex justify-between text-sm">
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
                <strong>Suma do zapłaty</strong>
                <p className="text-primary text-2xl font-bold">
                    {formatPrice(totalPrice)} zł
                </p>
            </div>
        </CardContent>
    </Card>
);
