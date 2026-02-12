'use client';

import { Calendar, Clock, GraduationCap, Phone } from 'lucide-react';

import { BgIcon } from '@/components/BgIcon';
import { cn } from '@/lib/cn';
import { formatDate, formatDateTime } from '@/utils/date';

import { courseStatusMeta } from '../lib/constants';
import type { StudentCourse } from '../lib/schemas';
import { getMinimumHours } from '../lib/utils';
import { CourseMetaRow } from './CourseMetaRow';
import { CourseProgressPanel } from './CourseProgressPanel';

interface StudentCourseCardProps {
    course: StudentCourse;
}

export const StudentCourseCard = ({ course }: StudentCourseCardProps) => {
    const status = courseStatusMeta[course.status];
    const min = getMinimumHours(course.category);

    const theoryMinTotal = min.theoryMin + min.firstAidMin;
    const theoryDoneTotal =
        course.theoryHoursCompleted + (course.firstAidHoursCompleted ?? 0);

    const startedLabel = formatDate(course.startedAt, { long: true });
    const lastLessonLabel = course.lastLessonAt
        ? formatDateTime(course.lastLessonAt)
        : '—';
    const nextLessonLabel = course.nextLessonAt
        ? formatDateTime(course.nextLessonAt)
        : '—';

    return (
        <div
            className={cn(
                'rounded-lg border p-4',
                'bg-card text-foreground border-border',
                'flex items-start gap-4',
            )}
        >
            <div
                className={cn(
                    'size-14 shrink-0 rounded-xl',
                    'bg-primary text-primary-foreground',
                    'flex items-center justify-center',
                    'text-xl font-bold',
                )}
                aria-hidden="true"
            >
                {course.category}
            </div>

            <div className="min-w-0 flex-1 space-y-2">
                <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                        <p className="truncate font-bold">
                            Kurs kat. {course.category}{' '}
                            <span
                                className={cn(
                                    'ms-2 inline-flex items-center rounded-md px-2 py-1 text-xs',
                                    status.badgeClassName,
                                )}
                            >
                                {status.label}
                            </span>
                        </p>
                        <p className="text-muted-foreground text-sm">
                            {course.school.name}, {course.school.city}
                        </p>
                    </div>
                </div>

                <div className="grid gap-2 sm:grid-cols-2">
                    <CourseMetaRow
                        icon={Calendar}
                        iconColor="blue"
                        label="Rozpoczęty"
                    >
                        <time
                            className="text-sm font-bold"
                            dateTime={course.startedAt.toISOString()}
                        >
                            {startedLabel}
                        </time>
                    </CourseMetaRow>

                    <CourseMetaRow
                        icon={GraduationCap}
                        iconColor="purple"
                        label="Instruktor prowadzący"
                    >
                        <p className="truncate text-sm font-bold">
                            {course.leadInstructor?.fullName ?? '—'}
                        </p>
                    </CourseMetaRow>

                    <CourseMetaRow
                        icon={Clock}
                        iconColor="gray"
                        label="Ostatnie zajęcia"
                    >
                        <p className="truncate text-sm font-bold">{lastLessonLabel}</p>
                    </CourseMetaRow>

                    <CourseMetaRow
                        icon={Clock}
                        iconColor="gray"
                        label="Najbliższe zajęcia"
                    >
                        <p className="truncate text-sm font-bold">{nextLessonLabel}</p>
                    </CourseMetaRow>
                </div>

                <CourseProgressPanel
                    theoryDoneTotal={theoryDoneTotal}
                    theoryMinTotal={theoryMinTotal}
                    practiceDone={course.practiceHoursCompleted}
                    practiceMin={min.practiceMin}
                />

                {course.leadInstructor?.phone ? (
                    <div className="flex items-center gap-2 text-sm">
                        <BgIcon icon={Phone} color="green" size="default" />
                        <span className="text-muted-foreground">Kontakt:</span>
                        <span className="font-bold">{course.leadInstructor.phone}</span>
                    </div>
                ) : null}
            </div>
        </div>
    );
};
