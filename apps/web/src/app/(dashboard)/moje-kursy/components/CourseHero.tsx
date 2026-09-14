import { Heading } from '@/components/Heading';
import {
    CoursePaymentStatusBadge,
    CourseStatusBadge,
} from '@/components/status';
import { Card, CardContent } from '@/components/ui/card';

import { formatDate, formatDateTime } from '@/lib/formatters/date';
import type { PaymentStatus } from '@/lib/status/payments';

import type { MyCourse } from '../lib/schemas';
import { formatCourseTitle } from '../lib/utils';
import { CourseClosureNote } from './CourseClosureNote';
import { CourseProgressCard } from './CourseProgressCard';

interface CourseHeroProps {
    course: MyCourse;
    paymentStatus: PaymentStatus;
}

export const CourseHero = ({ course, paymentStatus }: CourseHeroProps) => (
    <Card marker>
        <CardContent className="space-y-6 p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex min-w-0 items-start gap-4">
                    <span
                        className="bg-primary/10 text-primary-text font-heading flex size-12 shrink-0 items-center justify-center rounded-md text-lg font-bold"
                        aria-hidden="true"
                    >
                        {course.category}
                    </span>
                    <div className="min-w-0 space-y-1">
                        <Heading level={2} className="leading-tight">
                            {formatCourseTitle(course)}
                        </Heading>
                        <p className="text-muted-foreground text-sm">
                            {course.school.name}, {course.school.city}
                        </p>
                        <div className="text-muted-foreground flex flex-wrap gap-x-4 gap-y-1 pt-1 text-xs">
                            <span>
                                Rozpoczęty {formatDate(course.startedAt)}
                            </span>
                            {course.lastLessonAt && (
                                <span>
                                    Ostatnia lekcja{' '}
                                    {formatDateTime(course.lastLessonAt)}
                                </span>
                            )}
                        </div>
                        <CourseClosureNote course={course} />
                    </div>
                </div>

                <div className="flex flex-wrap gap-2 sm:justify-end">
                    <CourseStatusBadge status={course.status} />
                    <CoursePaymentStatusBadge status={paymentStatus} />
                </div>
            </div>

            <div className="border-t pt-5">
                <h3 className="font-heading text-label text-muted-foreground mb-4 uppercase">
                    Postęp kursu
                </h3>
                <CourseProgressCard progress={course.progress} />
            </div>
        </CardContent>
    </Card>
);
