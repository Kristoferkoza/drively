'use client';

import {
    BookOpen,
    Building2,
    Calendar,
    Car,
    Clock,
    Phone,
    Shield,
    User,
} from 'lucide-react';

import { IconText } from '@/components/IconText';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';

import { cn } from '@/lib/cn';

import { COURSE_STATUS_META } from '../../lib/constants';
import type { StudentCourse } from '../../lib/schemas';
import { formatDateLabel, formatDateTimeLabel } from '../../lib/utils';
import { CourseStat } from './CourseStat';
import { ProgressRow } from './ProgressRow';

export const CourseCard = ({ course }: { course: StudentCourse }) => {
    const status = COURSE_STATUS_META[course.status];
    const isActive = status.isActiveStyle === true;

    const title = course.courseLabel
        ? `Kat. ${course.category} — ${course.courseLabel}`
        : `Kat. ${course.category}`;

    return (
        <Card
            className={cn(
                'border-border border shadow-sm transition-all',
                isActive && 'border-primary/30 ring-primary/10 ring-1',
            )}
        >
            <CardContent className="space-y-4 p-4">
                {/* Header */}
                <div className="flex items-start gap-3">
                    <div
                        className={cn(
                            'flex size-11 shrink-0 items-center justify-center rounded-xl text-lg font-bold',
                            isActive
                                ? 'bg-primary text-primary-foreground'
                                : 'bg-muted text-muted-foreground',
                        )}
                        aria-hidden="true"
                    >
                        {course.category}
                    </div>

                    <div>
                        <div className="flex flex-wrap items-center gap-x-2">
                            <h3 className="font-bold">{title}</h3>

                            <Badge
                                variant={status.badgeVariant}
                                className="text-[10px]"
                                showIcon={false}
                            >
                                {status.label}
                            </Badge>
                        </div>

                        <IconText
                            icon={Building2}
                            className="text-muted-foreground gap-1 text-xs"
                            iconClassName="size-3"
                        >
                            {course.instructor.name}
                        </IconText>
                    </div>
                </div>

                {/* Instructor */}
                <div className="bg-muted/50 flex items-center gap-4 rounded-md px-3 py-2 text-sm">
                    <IconText
                        icon={User}
                        className="gap-1 font-bold"
                        iconClassName="size-3"
                    >
                        {course.instructor.name}
                    </IconText>

                    {course.instructor.phone ? (
                        <IconText
                            icon={Phone}
                            className="gap-1 whitespace-nowrap"
                            iconClassName="size-3"
                        >
                            {course.instructor.phone}
                        </IconText>
                    ) : null}
                </div>

                {/* Dates */}
                <div className="grid grid-cols-3 gap-2 text-sm">
                    <CourseStat
                        icon={Calendar}
                        label="Start"
                        value={formatDateLabel(course.startedAt)}
                    />
                    <CourseStat
                        icon={Clock}
                        label="Ostatnie"
                        value={formatDateTimeLabel(course.lastLessonAt ?? null)}
                    />
                    <CourseStat
                        icon={Calendar}
                        label="Kolejne"
                        value={formatDateTimeLabel(course.nextLessonAt ?? null)}
                    />
                </div>

                {/* Progress */}
                <div className="space-y-3 pt-1">
                    <ProgressRow
                        label="Teoria"
                        done={course.progress.theory.done}
                        required={course.progress.theory.required}
                        icon={BookOpen}
                    />
                    <ProgressRow
                        label="Pierwsza pomoc"
                        done={course.progress.firstAid.done}
                        required={course.progress.firstAid.required}
                        icon={Shield}
                    />
                    <ProgressRow
                        label="Praktyka"
                        done={course.progress.practice.done}
                        required={course.progress.practice.required}
                        icon={Car}
                    />
                </div>
            </CardContent>
        </Card>
    );
};
