import { isTimeHHmm, timeToMinutes } from '@/lib/time';

export const bookableSlotDurationOptions = [
    { value: '60', label: '60 minut' },
    { value: '90', label: '90 minut' },
    { value: '120', label: '120 minut' },
] as const;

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
