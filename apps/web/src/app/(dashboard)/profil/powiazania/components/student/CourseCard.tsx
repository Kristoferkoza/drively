'use client';

import { BookOpen, Calendar, Car, Clock, Phone, User } from 'lucide-react';

import { IconText } from '@/components/IconText';
import { Card, CardContent } from '@/components/ui/card';

import {
    getCombinedTheoryProgress,
    toLessonDateTime,
} from '@/app/(dashboard)/moje-kursy/lib/utils';
import { formatTheoryAndFirstAidHours } from '@/lib/course-first-aid-hours';
import { formatDate, formatDateTime } from '@/lib/formatters/date';
import { myCourseRoutes } from '@/lib/routes/my-courses';
import {
    getCourseStatusLabel,
    getCourseStatusVariant,
    isActiveCourseStatus,
} from '@/lib/status/courses';

import type { StudentCourse } from '../../lib/schemas';
import { CourseCardHeader } from './CourseCardHeader';
import { CourseStat } from './CourseStat';
import { ProgressRow } from './ProgressRow';

export const CourseCard = ({ course }: { course: StudentCourse }) => {
    const {
        uuid,
        category,
        instructor,
        lastLessonAt,
        nextLesson,
        progress,
        school,
        startedAt,
        status,
        courseLabel,
    } = course;

    const isActive = isActiveCourseStatus(status);

    const title = courseLabel
        ? `Kat. ${category} - ${courseLabel}`
        : `Kat. ${category}`;

    // First aid is a legal subset of theory hours, not a separate
    // block next to it.
    const theoryProgress = getCombinedTheoryProgress(
        progress.theory,
        progress.firstAid,
    );

    return (
        <Card
            variant={isActive ? 'summary' : 'default'}
            className="hover:border-primary/60"
        >
            <CardContent className="space-y-4 p-4">
                {/* Header */}
                <CourseCardHeader
                    category={category}
                    title={title}
                    href={myCourseRoutes.details.format({ courseUuid: uuid })}
                    isActive={isActive}
                    badgeVariant={getCourseStatusVariant(status)}
                    label={getCourseStatusLabel(status)}
                    schoolName={school.name}
                />

                {/* Instructor */}
                <div className="bg-muted/50 flex items-center gap-4 rounded-md px-3 py-2 text-sm">
                    <IconText
                        icon={User}
                        className="gap-1 font-bold"
                        iconClassName="size-3"
                    >
                        {instructor.name}
                    </IconText>

                    {instructor.phone && (
                        <IconText
                            icon={Phone}
                            className="gap-1 whitespace-nowrap"
                            iconClassName="size-3"
                        >
                            {instructor.phone}
                        </IconText>
                    )}
                </div>

                {/* Dates */}
                <div className="grid grid-cols-3 gap-2 text-sm">
                    <CourseStat
                        icon={Calendar}
                        label="Start"
                        value={formatDate(startedAt)}
                    />
                    <CourseStat
                        icon={Clock}
                        label="Ostatnie"
                        value={formatDateTime(lastLessonAt)}
                    />
                    <CourseStat
                        icon={Calendar}
                        label="Kolejne"
                        value={formatDateTime(
                            nextLesson
                                ? toLessonDateTime(
                                      nextLesson,
                                      nextLesson.startTime,
                                  )
                                : null,
                        )}
                    />
                </div>

                {/* Progress */}
                <div className="space-y-3 pt-1">
                    <ProgressRow
                        label="Teoria"
                        done={theoryProgress.done}
                        required={theoryProgress.required}
                        icon={BookOpen}
                        caption={formatTheoryAndFirstAidHours(
                            progress.theory,
                            progress.firstAid,
                        )}
                    />
                    <ProgressRow
                        label="Praktyka"
                        done={progress.practice.done}
                        required={progress.practice.required}
                        icon={Car}
                    />
                </div>
            </CardContent>
        </Card>
    );
};
