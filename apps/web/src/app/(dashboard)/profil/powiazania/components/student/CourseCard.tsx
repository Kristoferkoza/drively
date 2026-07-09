'use client';

import {
    BookOpen,
    Calendar,
    Car,
    Clock,
    Phone,
    Shield,
    User,
} from 'lucide-react';

import { IconText } from '@/components/IconText';
import { Card, CardContent } from '@/components/ui/card';

import { cn } from '@/lib/cn';
import {
    getCourseStatusLabel,
    getCourseStatusVariant,
    isActiveCourseStatus,
} from '@/lib/status/courses';

import type { StudentCourse } from '../../lib/schemas';
import { formatDateLabel, formatDateTimeLabel } from '../../lib/utils';
import { CourseCardHeader } from './CourseCardHeader';
import { CourseStat } from './CourseStat';
import { ProgressRow } from './ProgressRow';

export const CourseCard = ({ course }: { course: StudentCourse }) => {
    const {
        category,
        instructor,
        lastLessonAt,
        nextLessonAt,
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

    return (
        <Card
            className={cn(
                'border-border border shadow-sm transition-all',
                isActive && 'border-primary/30 ring-primary/10 ring-1',
            )}
        >
            <CardContent className="space-y-4 p-4">
                {/* Header */}
                <CourseCardHeader
                    category={category}
                    title={title}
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
                        value={formatDateLabel(startedAt)}
                    />
                    <CourseStat
                        icon={Clock}
                        label="Ostatnie"
                        value={formatDateTimeLabel(lastLessonAt)}
                    />
                    <CourseStat
                        icon={Calendar}
                        label="Kolejne"
                        value={formatDateTimeLabel(nextLessonAt)}
                    />
                </div>

                {/* Progress */}
                <div className="space-y-3 pt-1">
                    <ProgressRow
                        label="Teoria"
                        done={progress.theory.done}
                        required={progress.theory.required}
                        icon={BookOpen}
                    />
                    <ProgressRow
                        label="Pierwsza pomoc"
                        done={progress.firstAid.done}
                        required={progress.firstAid.required}
                        icon={Shield}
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
