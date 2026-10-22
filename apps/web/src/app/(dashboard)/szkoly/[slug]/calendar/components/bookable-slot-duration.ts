import {
    DEFAULT_PREFERRED_LESSON_DURATION_MINUTES,
    isPreferredLessonDurationMinutes,
    preferredLessonDurationOptions,
} from '@/lib/lesson/preferred-lesson-duration';
import { isTimeHHmm, timeToMinutes } from '@/lib/time';

export const bookableSlotDurationOptions = preferredLessonDurationOptions;

const DEFAULT_BOOKABLE_SLOT_DURATION = String(
    DEFAULT_PREFERRED_LESSON_DURATION_MINUTES,
);

export const getDefaultBookableSlotDuration = (
    startTime: string,
    endTime: string,
): string => {
    if (!isTimeHHmm(startTime) || !isTimeHHmm(endTime)) {
        return DEFAULT_BOOKABLE_SLOT_DURATION;
    }

    const duration = timeToMinutes(endTime) - timeToMinutes(startTime);

    return isPreferredLessonDurationMinutes(duration)
        ? String(duration)
        : DEFAULT_BOOKABLE_SLOT_DURATION;
};
