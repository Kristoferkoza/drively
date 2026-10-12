import { CalendarDays, MapPin } from 'lucide-react';

import {
    DetailSectionCard,
    DetailSectionTitle,
} from '@/components/DetailSectionCard';
import { EmptyState } from '@/components/EmptyState';
import { IconText } from '@/components/IconText';
import { RecordRow } from '@/components/RecordRow';
import { LessonStatusBadge, LessonTimeLabel } from '@/components/status';
import { Badge } from '@/components/ui/badge';

import type { LessonSchedulingOptions } from '@/lib/lesson/schemas';

import { buildCourseEnrollmentLessonSourceKey } from '../../lekcje/lib/lesson-source';
import { LessonScheduleDialog } from '../../lekcje/nadchodzace/components/LessonScheduleDialog';
import { getCourseLessonsEmptyDescription } from '../../shared/lib/empty-states';
import type { SchoolStudentDetail } from '../lib/schemas';
import type { CourseInstallmentSummary } from '../lib/schemas/installment';

interface StudentCourseRecentLessonsCardProps {
    schoolSlug: string;
    student: SchoolStudentDetail;
    schedulingOptions?: LessonSchedulingOptions | null;
    installments?: CourseInstallmentSummary | null;
    openSchedulingOnMount?: boolean;
    canManageLessons: boolean;
    canInviteStudents: boolean;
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
            accountActivated: student.accountActivated,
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
    canInviteStudents,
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
                            Najpierw najbliższe jazdy tego kursu, niżej te,
                            które już minęły.
                        </p>
                    </div>

                    {canScheduleLesson && studentSchedulingOptions && (
                        <LessonScheduleDialog
                            schoolSlug={schoolSlug}
                            options={studentSchedulingOptions}
                            defaultInstructorUuid={student.instructor.uuid}
                            defaultLessonSourceKey={buildCourseEnrollmentLessonSourceKey(
                                student.uuid,
                            )}
                            defaultOpen={openSchedulingOnMount}
                            canInviteStudents={canInviteStudents}
                        />
                    )}
                </div>
            }
        >
            {student.recentLessons.length > 0 ? (
                <div className="space-y-2">
                    {student.recentLessons.map((lesson) => (
                        <RecordRow key={lesson.uuid}>
                            <div className="space-y-1 text-sm">
                                <LessonTimeLabel
                                    date={lesson.date}
                                    startTime={lesson.startTime}
                                    endTime={lesson.endTime}
                                />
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
                            <div className="flex flex-wrap items-center justify-end gap-2">
                                {lesson.isOwnLesson && (
                                    <Badge variant="primary" showIcon={false}>
                                        Twoja jazda
                                    </Badge>
                                )}
                                <LessonStatusBadge status={lesson.status} />
                            </div>
                        </RecordRow>
                    ))}
                </div>
            ) : (
                <EmptyState
                    icon={CalendarDays}
                    title="Brak lekcji"
                    description={getCourseLessonsEmptyDescription({
                        canManageLessons,
                        canScheduleLesson,
                    })}
                    variant="inline"
                />
            )}
        </DetailSectionCard>
    );
};
