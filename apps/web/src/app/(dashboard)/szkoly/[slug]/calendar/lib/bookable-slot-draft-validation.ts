import {
    PREFERRED_LESSON_DURATION_CHOICES_LABEL,
    isPreferredLessonDurationMinutes,
} from '@/lib/lesson/preferred-lesson-duration';
import {
    isTimeHHmm,
    normalizeTimeHHmmInput,
    timeToMinutes,
} from '@/lib/time/utils';

import type { SchoolCalendarEvent } from '../../lib/schemas/calendar';
import {
    dateSchema,
    formatMinutesAsTime,
    getBookableSlotGenerationSlotLabel,
    normalizeTimeRange,
    type BookableSlotDraft,
    type NormalizedTimeRange,
} from './bookable-slot-generation-drafts';

interface BookableSlotDraftValidationIssue {
    slotId?: string;
    message: string;
}

export interface BookableSlotDraftValidationResult {
    isValid: boolean;
    issues: BookableSlotDraftValidationIssue[];
}

export interface BookableSlotDraftGapWarning {
    date: string;
    startTime: string;
    endTime: string;
    durationMinutes: number;
    message: string;
}

export interface BookableSlotDraftAvailabilityRange {
    date: string;
    startTime: string;
    endTime: string;
}

interface NormalizedDraftSlot {
    id: string;
    label: string;
    date: string;
    startTime: string;
    endTime: string;
    startMinutes: number;
    endMinutes: number;
}

const getDraftSlotLabel = (slot: BookableSlotDraft) =>
    getBookableSlotGenerationSlotLabel(slot);

const getNormalizedTime = (value: string) => normalizeTimeHHmmInput(value);

// The backend books a slot only inside the instructor's own segments, so a school range does not count.
export const isInstructorAvailabilityEvent = (
    event: Pick<SchoolCalendarEvent, 'type' | 'isBlocking' | 'instructorUuid'>,
    instructorUuid: string | undefined,
): boolean =>
    event.type === 'availability_segment' &&
    !event.isBlocking &&
    event.instructorUuid === instructorUuid;

export const getBookableSlotDraftAvailabilityRangesFromEvents = (
    events: readonly Pick<
        SchoolCalendarEvent,
        | 'type'
        | 'date'
        | 'startTime'
        | 'endTime'
        | 'instructorUuid'
        | 'isBlocking'
    >[],
    instructorUuid?: string,
): BookableSlotDraftAvailabilityRange[] =>
    events
        .filter((event) => isInstructorAvailabilityEvent(event, instructorUuid))
        .map((event) => ({
            date: event.date,
            startTime: event.startTime,
            endTime: event.endTime,
        }));

const validateSingleDraftSlot = (
    slot: BookableSlotDraft,
    issues: BookableSlotDraftValidationIssue[],
): NormalizedDraftSlot | null => {
    const label = getDraftSlotLabel(slot);
    const startTime = getNormalizedTime(slot.startTime);
    const endTime = getNormalizedTime(slot.endTime);
    const parsedDuration = Number(slot.durationMinutes);
    let hasError = false;

    if (!dateSchema.safeParse(slot.date).success) {
        issues.push({
            slotId: slot.id,
            message: `Termin ${label} ma niepoprawną datę.`,
        });
        hasError = true;
    }

    if (!isTimeHHmm(startTime) || !isTimeHHmm(endTime)) {
        issues.push({
            slotId: slot.id,
            message: `Termin ${label} ma niepoprawny format godzin.`,
        });
        hasError = true;
    }

    if (!isPreferredLessonDurationMinutes(parsedDuration)) {
        issues.push({
            slotId: slot.id,
            message: `Termin ${label} musi mieć długość ${PREFERRED_LESSON_DURATION_CHOICES_LABEL}.`,
        });
        hasError = true;
    }

    if (hasError) return null;

    const startMinutes = timeToMinutes(startTime);
    const endMinutes = timeToMinutes(endTime);

    if (startMinutes >= endMinutes) {
        issues.push({
            slotId: slot.id,
            message: `Termin ${label} musi kończyć się po godzinie rozpoczęcia.`,
        });
        return null;
    }

    const rangeDuration = endMinutes - startMinutes;
    if (rangeDuration !== parsedDuration) {
        issues.push({
            slotId: slot.id,
            message: `Termin ${label} trwa ${rangeDuration} min, ale wybrana długość to ${parsedDuration} min.`,
        });
        hasError = true;
    }

    if (hasError) return null;

    return {
        id: slot.id,
        label,
        date: slot.date,
        startTime,
        endTime,
        startMinutes,
        endMinutes,
    };
};

export const getBookableSlotDraftGapWarnings = (
    slots: readonly BookableSlotDraft[],
    availabilityRanges: readonly BookableSlotDraftAvailabilityRange[],
): BookableSlotDraftGapWarning[] => {
    const normalizedSlots: NormalizedDraftSlot[] = [];
    const ignoredIssues: BookableSlotDraftValidationIssue[] = [];

    slots.forEach((slot) => {
        const normalizedSlot = validateSingleDraftSlot(slot, ignoredIssues);
        if (normalizedSlot) normalizedSlots.push(normalizedSlot);
    });

    const availabilityRangesByDate = new Map<string, NormalizedTimeRange[]>();

    availabilityRanges.forEach((range) => {
        const normalizedRange = normalizeTimeRange(range);
        if (!normalizedRange) return;

        availabilityRangesByDate.set(normalizedRange.date, [
            ...(availabilityRangesByDate.get(normalizedRange.date) ?? []),
            normalizedRange,
        ]);
    });

    const slotsByDate = new Map<string, NormalizedDraftSlot[]>();
    normalizedSlots.forEach((slot) => {
        slotsByDate.set(slot.date, [
            ...(slotsByDate.get(slot.date) ?? []),
            slot,
        ]);
    });

    const warnings: BookableSlotDraftGapWarning[] = [];

    [...slotsByDate.entries()]
        .sort(([dateA], [dateB]) => dateA.localeCompare(dateB))
        .forEach(([date, dateSlots]) => {
            const sortedSlots = [...dateSlots].sort(
                (a, b) => a.startMinutes - b.startMinutes,
            );
            const dateAvailabilityRanges = availabilityRangesByDate.get(date);
            if (!dateAvailabilityRanges?.length) return;

            sortedSlots.forEach((slot, index) => {
                const previousSlot = sortedSlots[index - 1];
                if (!previousSlot) return;

                const gapStartMinutes = previousSlot.endMinutes;
                const gapEndMinutes = slot.startMinutes;
                if (gapEndMinutes <= gapStartMinutes) return;

                dateAvailabilityRanges.forEach((availabilityRange) => {
                    const warningStartMinutes = Math.max(
                        gapStartMinutes,
                        availabilityRange.startMinutes,
                    );
                    const warningEndMinutes = Math.min(
                        gapEndMinutes,
                        availabilityRange.endMinutes,
                    );
                    const warningDuration =
                        warningEndMinutes - warningStartMinutes;

                    if (warningDuration <= 0) return;

                    const startTime = formatMinutesAsTime(warningStartMinutes);
                    const endTime = formatMinutesAsTime(warningEndMinutes);

                    warnings.push({
                        date,
                        startTime,
                        endTime,
                        durationMinutes: warningDuration,
                        message: `${date}: przerwa ${warningDuration} min w dostępności instruktora między ${startTime} a ${endTime}.`,
                    });
                });
            });
        });

    return warnings;
};

const validateDraftSlotOverlaps = (
    slots: readonly NormalizedDraftSlot[],
    issues: BookableSlotDraftValidationIssue[],
) => {
    const slotsByDate = new Map<string, NormalizedDraftSlot[]>();

    slots.forEach((slot) => {
        slotsByDate.set(slot.date, [
            ...(slotsByDate.get(slot.date) ?? []),
            slot,
        ]);
    });

    slotsByDate.forEach((dateSlots) => {
        const [first, ...rest] = [...dateSlots].sort(
            (a, b) => a.startMinutes - b.startMinutes,
        );
        if (!first) return;

        let previous = first;
        for (const current of rest) {
            if (previous.endMinutes > current.startMinutes) {
                issues.push({
                    slotId: current.id,
                    message: `Termin ${current.label} nachodzi na termin ${previous.label}.`,
                });
            }
            if (current.endMinutes > previous.endMinutes) {
                previous = current;
            }
        }
    });
};

export const validateBookableSlotDrafts = (
    slots: readonly BookableSlotDraft[],
): BookableSlotDraftValidationResult => {
    const issues: BookableSlotDraftValidationIssue[] = [];

    if (slots.length === 0) {
        return {
            isValid: false,
            issues: [
                { message: 'Dodaj przynajmniej jeden termin do zapisania.' },
            ],
        };
    }

    const normalizedSlots: NormalizedDraftSlot[] = [];
    slots.forEach((slot) => {
        const normalizedSlot = validateSingleDraftSlot(slot, issues);
        if (normalizedSlot) normalizedSlots.push(normalizedSlot);
    });

    validateDraftSlotOverlaps(normalizedSlots, issues);

    return {
        isValid: issues.length === 0,
        issues,
    };
};
