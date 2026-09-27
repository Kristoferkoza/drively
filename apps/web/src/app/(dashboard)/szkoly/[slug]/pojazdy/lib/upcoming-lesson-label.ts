import { formatDate, formatHourMinute } from '@/lib/formatters/date';

import type { VehicleUpcomingLesson } from './types';

export const formatUpcomingLessonLabel = (lesson: VehicleUpcomingLesson) =>
    `${formatDate(lesson.date)}, ${formatHourMinute(lesson.startTime)}-${formatHourMinute(lesson.endTime)} (${lesson.studentName})`;
