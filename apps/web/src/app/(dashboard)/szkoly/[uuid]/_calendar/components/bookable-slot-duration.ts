import { preferredLessonDurationOptions } from '@/lib/lesson/preferred-lesson-duration';
import { isTimeHHmm, timeToMinutes } from '@/lib/time';

export const bookableSlotDurationOptions = preferredLessonDurationOptions;

const DEFAULT_BOOKABLE_SLOT_DURATION = '90';
const availableDurationValues = new Set<string>(
    bookableSlotDurationOptions.map((option) => option.value),
);

export const getDefaultBookableSlotDuration = (
    startTime: string,
    endTime: string,
): string => {
    if (!isTimeHHmm(startTime) || !isTimeHHmm(endTime)) {
        return DEFAULT_BOOKABLE_SLOT_DURATION;
    }

    const duration = timeToMinutes(endTime) - timeToMinutes(startTime);
    const durationValue = String(duration);

    return availableDurationValues.has(durationValue)
        ? durationValue
        : DEFAULT_BOOKABLE_SLOT_DURATION;
};
