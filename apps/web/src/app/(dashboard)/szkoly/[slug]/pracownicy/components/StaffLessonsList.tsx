import { CalendarDays } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import { LessonStatusBadge, LessonTimeLabel } from '@/components/status';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import type { StaffMemberDetails } from '../lib/schemas';

interface StaffLessonsListProps {
    emptyText: string;
    lessons: StaffMemberDetails['upcomingLessons'];
    title: string;
}

export const StaffLessonsList = ({
    emptyText,
    lessons,
    title,
}: StaffLessonsListProps) => (
    <Card>
        <CardHeader>
            <CardTitle>{title}</CardTitle>
        </CardHeader>
        <CardContent>
            {lessons.length > 0 ? (
                <div className="space-y-2">
                    {lessons.map((lesson) => (
                        <div
                            key={lesson.uuid}
                            className="flex flex-col gap-2 border-b py-3 last:border-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                        >
                            <div className="space-y-1 text-sm">
                                <LessonTimeLabel
                                    date={lesson.date}
                                    startTime={lesson.startTime}
                                    endTime={lesson.endTime}
                                />
                                <div className="text-muted-foreground text-xs">
                                    {lesson.studentName} · {lesson.vehicleName}
                                </div>
                            </div>
                            <LessonStatusBadge status={lesson.status} />
                        </div>
                    ))}
                </div>
            ) : (
                <EmptyState
                    icon={CalendarDays}
                    title="Brak lekcji"
                    description={emptyText}
                    variant="inline"
                />
            )}
        </CardContent>
    </Card>
);
