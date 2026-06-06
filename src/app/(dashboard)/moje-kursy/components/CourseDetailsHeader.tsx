import {
    CoursePaymentStatusBadge,
    CourseStatusBadge,
} from '@/components/status';
import { CardHeader, CardTitle } from '@/components/ui/card';

import type { PaymentStatus } from '@/lib/status/payments';

import type { MyCourse } from '../lib/schemas';
import { formatCourseTitle } from '../lib/utils';

interface CourseDetailsHeaderProps {
    course: MyCourse;
    paymentStatus: PaymentStatus;
}

export const CourseDetailsHeader = ({
    course,
    paymentStatus,
}: CourseDetailsHeaderProps) => {
    const title = formatCourseTitle(course);

    return (
        <CardHeader className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
                <CardTitle>{title}</CardTitle>
                <CourseStatusBadge status={course.status} />
                <CoursePaymentStatusBadge status={paymentStatus} />
            </div>

            <p className="text-muted-foreground text-sm">
                {course.school.name}, {course.school.city}
            </p>
        </CardHeader>
    );
};
