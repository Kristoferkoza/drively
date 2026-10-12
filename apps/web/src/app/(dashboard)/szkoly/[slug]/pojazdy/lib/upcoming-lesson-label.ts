import { formatDate, formatHourMinute } from '@/lib/formatters/date';
import { appendQueryString, schoolRoutes } from '@/lib/routes';

import type { VehicleUpcomingLesson } from './types';

export const formatUpcomingLessonLabel = (lesson: VehicleUpcomingLesson) =>
    `${formatDate(lesson.date)}, ${formatHourMinute(lesson.startTime)}-${formatHourMinute(lesson.endTime)} (${lesson.studentName})`;

// `totalCount` is what this reader may see; `scheduledLessonsCount` is the whole school's.
export const describeAffectedLessons = ({
    shown,
    totalCount,
    scheduledLessonsCount,
}: {
    shown: number;
    totalCount: number;
    scheduledLessonsCount: number;
}) => ({
    truncated: shown < totalCount,
    noneVisible: totalCount === 0,
    scopeNarrowed: totalCount < scheduledLessonsCount,
});

export const getVehicleLessonsHref = (
    schoolSlug: string,
    vehicleUuid: string,
) =>
    appendQueryString(
        schoolRoutes.lessonTab.format({ schoolSlug, tab: 'nadchodzace' }),
        new URLSearchParams({ pojazd: vehicleUuid }),
    );
