import { CalendarDays } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import { LessonStatusBadge } from '@/components/status';
import { DateTime } from '@/components/time/DateTime';

import type { SchoolStudentDetail } from '../lib/schemas';

interface StudentCourseRecentLessonsCardProps {
    recentLessons: SchoolStudentDetail['recentLessons'];
}

export const StudentCourseRecentLessonsCard = ({
    recentLessons,
}: StudentCourseRecentLessonsCardProps) => (
    <div className="space-y-3 rounded-xl border p-4">
        <h2 className="text-sm font-bold">Ostatnie lekcje</h2>
        {recentLessons.length > 0 ? (
            <div className="space-y-2">
                {recentLessons.map((lesson) => (
                    <div
                        key={lesson.uuid}
                        className="bg-muted flex flex-col gap-2 rounded-lg p-3 sm:flex-row sm:items-center sm:justify-between"
                    >
                        <div className="space-y-1 text-sm">
                            <div className="font-bold">
                                <DateTime date={lesson.date} /> ·{' '}
                                {lesson.startTime.slice(0, 5)}-
                                {lesson.endTime.slice(0, 5)}
                            </div>
                            <div className="text-muted-foreground text-xs">
                                {lesson.instructorName} · {lesson.vehicleName}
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
                description="Ten kursant nie ma jeszcze lekcji w systemie."
                variant="inline"
            />
        )}
    </div>
);
