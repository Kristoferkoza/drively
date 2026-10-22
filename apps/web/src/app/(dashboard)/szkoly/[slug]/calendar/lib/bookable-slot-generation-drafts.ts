import { z } from 'zod';

import {
    DEFAULT_PREFERRED_LESSON_DURATION_MINUTES,
    isPreferredLessonDurationMinutes,
    type PreferredLessonDurationMinutes,
} from '@/lib/lesson/preferred-lesson-duration';
import {
    isTimeHHmm,
    normalizeTimeHHmmInput,
    timeToMinutes,
} from '@/lib/time/utils';

import type { BookableSlotGenerationPreview } from './schemas';

export interface BookableSlotDraft {
    id: string;
    date: string;
    startTime: string;
    endTime: string;
    durationMinutes: string;
}

export interface BookableSlotDraftGroup {
    date: string;
    slots: BookableSlotDraft[];
}

interface BuildNextBookableSlotDraftOptions {
    id: string;
    fallbackDate: string;
    preferredDurationMinutes: string | number;
}

interface CopyBookableSlotDraftOptions {
    id: string;
}

export const dateSchema = z.iso.date();

const getGeneratedBookableSlotDuration = (
    value: string | number,
): PreferredLessonDurationMinutes => {
    const duration = Number(value);
    if (isPreferredLessonDurationMinutes(duration)) return duration;
    return DEFAULT_PREFERRED_LESSON_DURATION_MINUTES;
};

export const formatMinutesAsTime = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;
    return `${String(hours).padStart(2, '0')}:${String(
        remainingMinutes,
    ).padStart(2, '0')}`;
};

const addDaysToIsoDate = (date: string, days: number) => {
    if (!dateSchema.safeParse(date).success) return null;

    const [year = 0, month = 1, day = 1] = date.split('-').map(Number);
    const nextDate = new Date(Date.UTC(year, month - 1, day + days));

    return [
        nextDate.getUTCFullYear(),
        String(nextDate.getUTCMonth() + 1).padStart(2, '0'),
        String(nextDate.getUTCDate()).padStart(2, '0'),
    ].join('-');
};

const getSortableDate = (date: string) =>
    dateSchema.safeParse(date).success ? date : '9999-12-31';

const getSortableStartMinutes = (startTime: string) => {
    const normalizedStartTime = normalizeTimeHHmmInput(startTime);
    return isTimeHHmm(normalizedStartTime)
        ? timeToMinutes(normalizedStartTime)
        : Number.MAX_SAFE_INTEGER;
};

export const sortBookableSlotDraftsChronologically = (
    slots: readonly BookableSlotDraft[],
): BookableSlotDraft[] =>
    [...slots].sort((a, b) => {
        const dateComparison = getSortableDate(a.date).localeCompare(
            getSortableDate(b.date),
        );
        if (dateComparison !== 0) return dateComparison;

        const startComparison =
            getSortableStartMinutes(a.startTime) -
            getSortableStartMinutes(b.startTime);
        if (startComparison !== 0) return startComparison;

        return a.id.localeCompare(b.id);
    });

export const groupBookableSlotDraftsByDate = (
    slots: readonly BookableSlotDraft[],
): BookableSlotDraftGroup[] => {
    const groups: BookableSlotDraftGroup[] = [];

    sortBookableSlotDraftsChronologically(slots).forEach((slot) => {
        const currentGroup = groups.at(-1);
        if (currentGroup?.date === slot.date) {
            currentGroup.slots.push(slot);
            return;
        }

        groups.push({ date: slot.date, slots: [slot] });
    });

    return groups;
};

export interface NormalizedTimeRange {
    date: string;
    startMinutes: number;
    endMinutes: number;
}

// A range with an invalid date, an unparseable time or no length is dropped.
export const normalizeTimeRange = (range: {
    date: string;
    startTime: string;
    endTime: string;
}): NormalizedTimeRange | null => {
    const startTime = normalizeTimeHHmmInput(range.startTime);
    const endTime = normalizeTimeHHmmInput(range.endTime);

    if (!dateSchema.safeParse(range.date).success) return null;
    if (!isTimeHHmm(startTime) || !isTimeHHmm(endTime)) return null;

    const startMinutes = timeToMinutes(startTime);
    const endMinutes = timeToMinutes(endTime);
    if (endMinutes <= startMinutes) return null;

    return { date: range.date, startMinutes, endMinutes };
};

const getLastValidDraftSlot = (slots: readonly BookableSlotDraft[]) => {
    const normalizedSlots = slots
        .map(normalizeTimeRange)
        .filter((slot): slot is NormalizedTimeRange => Boolean(slot))
        .sort((a, b) => {
            if (a.date !== b.date) return a.date.localeCompare(b.date);
            return a.startMinutes - b.startMinutes;
        });

    return normalizedSlots.at(-1);
};

export const buildNextBookableSlotDraft = (
    slots: readonly BookableSlotDraft[],
    options: BuildNextBookableSlotDraftOptions,
): BookableSlotDraft => {
    const durationMinutes = getGeneratedBookableSlotDuration(
        options.preferredDurationMinutes,
    );
    const lastSlot = getLastValidDraftSlot(slots);
    const date = lastSlot?.date ?? options.fallbackDate;
    const defaultStartMinutes = 8 * 60;
    const latestStartMinutes = 24 * 60 - durationMinutes;
    const preferredStartMinutes = lastSlot?.endMinutes ?? defaultStartMinutes;
    const startMinutes =
        preferredStartMinutes <= latestStartMinutes
            ? preferredStartMinutes
            : defaultStartMinutes;
    const endMinutes = startMinutes + durationMinutes;

    return {
        id: options.id,
        date,
        startTime: formatMinutesAsTime(startMinutes),
        endTime: formatMinutesAsTime(endMinutes),
        durationMinutes: String(durationMinutes),
    };
};

export const duplicateBookableSlotDraft = (
    slot: BookableSlotDraft,
    options: CopyBookableSlotDraftOptions,
): BookableSlotDraft => ({
    ...slot,
    id: options.id,
});

export const copyBookableSlotDraftToNextDay = (
    slot: BookableSlotDraft,
    options: CopyBookableSlotDraftOptions,
): BookableSlotDraft => ({
    ...slot,
    id: options.id,
    date: addDaysToIsoDate(slot.date, 1) ?? slot.date,
});

export const calculateBookableSlotDraftEndTime = (
    startTime: string,
    durationMinutesValue: string | number,
): string | null => {
    const normalizedStartTime = normalizeTimeHHmmInput(startTime);
    if (!isTimeHHmm(normalizedStartTime)) return null;

    const durationMinutes = Number(durationMinutesValue);
    if (!isPreferredLessonDurationMinutes(durationMinutes)) return null;

    const endMinutes = timeToMinutes(normalizedStartTime) + durationMinutes;
    if (endMinutes > 24 * 60) return null;

    return formatMinutesAsTime(endMinutes);
};

export const flattenBookableSlotGenerationPreview = (
    preview: BookableSlotGenerationPreview,
): BookableSlotDraft[] => {
    const slots: BookableSlotDraft[] = [];

    preview.days.forEach((day) => {
        day.slots.forEach((slot, slotIndex) => {
            slots.push({
                id: `${day.date}-${slot.startTime}-${slot.endTime}-${slotIndex}`,
                date: day.date,
                startTime: slot.startTime,
                endTime: slot.endTime,
                durationMinutes: String(slot.durationMinutes),
            });
        });
    });

    return slots;
};

export const getBookableSlotGenerationSlotLabel = (
    slot: Pick<BookableSlotDraft, 'date' | 'startTime' | 'endTime'>,
) => `${slot.date}, ${slot.startTime}-${slot.endTime}`;

export const countBookableSlotDraftsByDate = (
    slots: readonly BookableSlotDraft[],
): { date: string; count: number }[] =>
    groupBookableSlotDraftsByDate(slots).map((group) => ({
        date: group.date,
        count: group.slots.length,
    }));
