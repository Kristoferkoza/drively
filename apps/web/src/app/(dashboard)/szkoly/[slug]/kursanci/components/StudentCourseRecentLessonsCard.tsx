import { CalendarDays, MapPin } from 'lucide-react';

import {
    DetailSectionCard,
    DetailSectionTitle,
} from '@/components/DetailSectionCard';
import { EmptyState } from '@/components/EmptyState';
import { IconText } from '@/components/IconText';
import { LessonStatusBadge } from '@/components/status';
import { DateTime } from '@/components/time/DateTime';

import type { LessonSchedulingOptions } from '@/lib/lesson/schemas';

import { LessonScheduleDialog } from '../../lekcje/nadchodzace/components/LessonScheduleDialog';
import type { SchoolStudentDetail } from '../lib/schemas';
import type { CourseInstallmentSummary } from '../lib/schemas/installment';

interface StudentCourseRecentLessonsCardProps {
    schoolSlug: string;
    student: SchoolStudentDetail;
    schedulingOptions?: LessonSchedulingOptions | null;
    installments?: CourseInstallmentSummary | null;
    openSchedulingOnMount?: boolean;
    canManageLessons: boolean;
}

const buildStudentSchedulingOptions = (
    student: SchoolStudentDetail,
    options: LessonSchedulingOptions,
    // This screen is the other place the office schedules a lesson from
    // (`?planuj=1`), so it carries the same warning the lesson picker does.
    overdueInstallmentAmount: number,
): LessonSchedulingOptions => ({
    students: [
        {
            uuid: student.uuid,
            name: student.fullName,
            email: student.email,
            category: student.category,
            // this picker offers exactly one course, so the date is not
            // telling anything apart here. It still has to be this course's
            // own, because the label prints it either way.
            startedAt: student.startedAt,
            overdueInstallmentAmount,
        },
    ],
    drivingHourBalances: [],
    instructors: options.instructors.filter((instructor) =>
        instructor.categories.includes(student.category),
    ),
    vehicles: options.vehicles.filter(
        (vehicle) => vehicle.category === student.category,
    ),
});

export const StudentCourseRecentLessonsCard = ({
    schoolSlug,
    student,
    schedulingOptions,
    installments = null,
    canManageLessons,
    openSchedulingOnMount = false,
}: StudentCourseRecentLessonsCardProps) => {
    const studentSchedulingOptions = schedulingOptions
        ? buildStudentSchedulingOptions(
              student,
              schedulingOptions,
              installments?.overdueAmount ?? 0,
          )
        : null;
    const canScheduleLesson =
        canManageLessons &&
        studentSchedulingOptions !== null &&
        studentSchedulingOptions.instructors.length > 0 &&
        studentSchedulingOptions.vehicles.length > 0;

    return (
        <DetailSectionCard
            header={
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <DetailSectionTitle>Lekcje kursanta</DetailSectionTitle>
                        <p className="text-muted-foreground text-xs">
                            Ostatnie i najbliższe jazdy przypisane do tego
                            kursu.
                        </p>
                    </div>

                    {canScheduleLesson && studentSchedulingOptions && (
                        <LessonScheduleDialog
                            schoolSlug={schoolSlug}
                            options={studentSchedulingOptions}
                            defaultInstructorUuid={student.instructor.uuid}
                            defaultOpen={openSchedulingOnMount}
                        />
                    )}
                </div>
            }
        >
            {student.recentLessons.length > 0 ? (
                <div className="space-y-2">
                    {student.recentLessons.map((lesson) => (
                        <div
                            key={lesson.uuid}
                            className="bg-muted flex flex-col gap-2 rounded-none p-3 sm:flex-row sm:items-center sm:justify-between"
                        >
                            <div className="space-y-1 text-sm">
                                <div className="font-bold">
                                    <DateTime date={lesson.date} /> ·{' '}
                                    {lesson.startTime.slice(0, 5)}-
                                    {lesson.endTime.slice(0, 5)}
                                </div>
                                <div className="text-muted-foreground text-xs">
                                    {lesson.instructorName} ·{' '}
                                    {lesson.vehicleName} · {lesson.topicLabel}
                                </div>
                                {lesson.startLocation && (
                                    <IconText
                                        icon={MapPin}
                                        iconClassName="size-3"
                                        className="text-muted-foreground text-xs"
                                    >
                                        {lesson.startLocation}
                                    </IconText>
                                )}
                                {lesson.startLocationNote && (
                                    <p className="text-muted-foreground text-xs">
                                        Dojazd: {lesson.startLocationNote}
                                    </p>
                                )}
                                {lesson.status === 'completed' &&
                                    lesson.completionNote && (
                                        <p className="text-muted-foreground text-xs">
                                            Notatka: {lesson.completionNote}
                                        </p>
                                    )}
                                {lesson.status === 'no_show' &&
                                    lesson.noShowNote && (
                                        <p className="text-muted-foreground text-xs">
                                            Nieobecność: {lesson.noShowNote}
                                        </p>
                                    )}
                            </div>
                            <LessonStatusBadge status={lesson.status} />
                        </div>
                    ))}
                </div>
            ) : (
                <EmptyState
                    icon={CalendarDays}
                    title="Brak lekcji"
                    description="Ten kursant nie ma jeszcze lekcji w systemie."
                    variant="inline"
                />
            )}
        </DetailSectionCard>
    );
};
