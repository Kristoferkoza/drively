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

import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';

import { cn } from '@/lib/cn';

import { COURSE_STATUS_META } from '../../lib/constants';
import type { StudentCourse } from '../../lib/schemas';
import { formatDateLabel, formatDateTimeLabel } from '../../lib/utils';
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

                    <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-foreground text-sm font-bold">
                                {title}
                            </h3>

                            <Badge
                                variant={status.badgeVariant}
                                className="px-1.5 py-0 text-[10px]"
                                showIcon={false}
                            >
                                {status.label}
                            </Badge>
                        </div>

                        <p className="text-muted-foreground mt-0.5 truncate text-xs">
                            <Building2
                                className="me-1 inline size-3 -translate-y-px"
                                aria-hidden="true"
                            />
                            {course.school.name}, {course.school.city}
                        </p>
                    </div>
                </div>

                {/* Instructor */}
                <div className="bg-muted/50 text-muted-foreground flex items-center gap-2 rounded-lg px-3 py-2 text-xs">
                    <User className="size-3.5 shrink-0" aria-hidden="true" />
                    <span className="text-foreground truncate font-bold">
                        {course.instructor.name}
                    </span>

                    {course.instructor.phone ? (
                        <>
                            <span className="text-border">·</span>
                            <Phone
                                className="size-3 shrink-0"
                                aria-hidden="true"
                            />
                            <span className="truncate">
                                {course.instructor.phone}
                            </span>
                        </>
                    ) : null}
                </div>

                {/* Dates */}
                <div className="grid grid-cols-3 gap-2 text-[11px]">
                    <div className="space-y-0.5">
                        <span className="text-muted-foreground flex items-center gap-1">
                            <Calendar className="size-3" aria-hidden="true" />{' '}
                            Start
                        </span>
                        <p className="text-foreground font-bold">
                            {formatDateLabel(course.startedAt)}
                        </p>
                    </div>

                    <div className="space-y-0.5">
                        <span className="text-muted-foreground flex items-center gap-1">
                            <Clock className="size-3" aria-hidden="true" />{' '}
                            Ostatnie
                        </span>
                        <p className="text-foreground font-bold">
                            {formatDateTimeLabel(course.lastLessonAt ?? null)}
                        </p>
                    </div>

                    <div className="space-y-0.5">
                        <span
                            className={cn(
                                'flex items-center gap-1',
                                course.nextLessonAt
                                    ? 'text-primary font-bold'
                                    : 'text-muted-foreground',
                            )}
                        >
                            <Calendar className="size-3" aria-hidden="true" />{' '}
                            Kolejne
                        </span>
                        <p
                            className={cn(
                                'font-bold',
                                course.nextLessonAt
                                    ? 'text-primary'
                                    : 'text-foreground',
                            )}
                        >
                            {formatDateTimeLabel(course.nextLessonAt ?? null)}
                        </p>
                    </div>
                </div>

                {/* Progress */}
                <div className="space-y-2.5 pt-1">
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
