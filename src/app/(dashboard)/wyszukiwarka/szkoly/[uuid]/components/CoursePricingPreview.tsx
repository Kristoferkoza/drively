import { Card, CardContent } from '@/components/ui/card';

import type { Course } from '@/lib/course/schemas';

export const CoursePricingPreview = ({ course }: { course: Course | null }) => {
    if (!course) return null;

    return (
        <Card className="border-primary">
            <CardContent className="space-y-3">
                <div className="flex items-center justify-between">
                    <div>
                        <p className="text-muted-foreground text-sm">
                            Kurs kategorii
                        </p>
                        <p className="text-foreground text-xl font-bold">
                            {course.category}
                        </p>
                    </div>

                    <div className="text-right">
                        <p className="text-muted-foreground text-sm">Cena od</p>
                        <p className="text-primary text-2xl font-bold">
                            {course.basePrice.toLocaleString('pl-PL')} zł
                        </p>
                    </div>
                </div>

                <div className="text-muted-foreground flex gap-4 text-sm">
                    <span>{course.theoryHours}h teorii</span>
                    <span>{course.practiceHours}h praktyki</span>
                    {course.installments.available && (
                        <span className="text-green-600">Raty dostępne</span>
                    )}
                </div>
            </CardContent>
        </Card>
    );
};
