import { z } from 'zod';

import { timeHHmmSchema } from '@/lib/time/schemas';
import {
    isTimeHHmm,
    normalizeTimeHHmmInput,
    timeToMinutes,
} from '@/lib/time/utils';

export const BOOKABLE_SLOT_GENERATION_DEFAULT_DURATION = 90;

export const generatedBookableSlotDurationSchema = z.union([
    z.literal(60),
    z.literal(90),
    z.literal(120),
]);

export const rawGeneratedBookableSlotSchema = z.object({
    startTime: timeHHmmSchema,
    endTime: timeHHmmSchema,
    durationMinutes: generatedBookableSlotDurationSchema,
});

export const rawBookableSlotGenerationRangeSchema = z.object({
    startTime: timeHHmmSchema,
    endTime: timeHHmmSchema,
    durationMinutes: z.number().int().positive(),
});

export const rawBookableSlotGenerationBlockedRangeSchema =
    rawBookableSlotGenerationRangeSchema.extend({
        source: z.enum([
            'instructor_unavailability',
            'scheduled_lesson',
            'existing_bookable_slot',
        ]),
        sourceLabel: z.string(),
        label: z.string(),
        description: z.string(),
    });

export const rawBookableSlotGenerationReplacementRangeSchema =
    rawBookableSlotGenerationRangeSchema.extend({
        uuid: z.uuid(),
        label: z.string(),
        description: z.string(),
    });

export const rawBookableSlotGenerationWarningSchema = z.object({
    code: z.enum([
        'no_availability',
        'fully_blocked',
        'past_day',
        'too_short_remaining_range',
    ]),
    message: z.string(),
});

export const rawBookableSlotGenerationDiagnosticsSchema = z.object({
    message: z.string(),
    warnings: z.array(rawBookableSlotGenerationWarningSchema),
    availabilityRanges: z.array(rawBookableSlotGenerationRangeSchema),
    remainingRanges: z.array(rawBookableSlotGenerationRangeSchema),
    replacementRanges: z.array(rawBookableSlotGenerationReplacementRangeSchema),
    blockedRanges: z.array(rawBookableSlotGenerationBlockedRangeSchema),
});

export const rawGeneratedBookableSlotDaySchema = z.object({
    date: z.iso.date(),
    weekday: z.number().int().min(0).max(6),
    slots: z.array(rawGeneratedBookableSlotSchema),
    diagnostics: rawBookableSlotGenerationDiagnosticsSchema,
});

export const rawBookableSlotGenerationPreviewSchema = z.object({
    instructorUuid: z.uuid(),
    dateFrom: z.iso.date(),
    dateTo: z.iso.date(),
    preferredDurationMinutes: generatedBookableSlotDurationSchema,
    replaceExistingFreeSlots: z.boolean(),
    existingSlotUuidsToDelete: z.array(z.uuid()),
    days: z.array(rawGeneratedBookableSlotDaySchema),
});

export const rawGeneratedBookableSlotCommitResponseSchema = z.object({
    instructorUuid: z.uuid(),
    createdCount: z.number().int().nonnegative(),
    deletedCount: z.number().int().nonnegative(),
});

export type GeneratedBookableSlotDuration = z.infer<
    typeof generatedBookableSlotDurationSchema
>;
export type GeneratedBookableSlot = z.infer<
    typeof rawGeneratedBookableSlotSchema
>;
export type BookableSlotGenerationRange = z.infer<
    typeof rawBookableSlotGenerationRangeSchema
>;
export type BookableSlotGenerationBlockedRange = z.infer<
    typeof rawBookableSlotGenerationBlockedRangeSchema
>;
export type BookableSlotGenerationReplacementRange = z.infer<
    typeof rawBookableSlotGenerationReplacementRangeSchema
>;
export type BookableSlotGenerationWarning = z.infer<
    typeof rawBookableSlotGenerationWarningSchema
>;
export type BookableSlotGenerationWarningCode =
    BookableSlotGenerationWarning['code'];
export type BookableSlotGenerationBlockedRangeSource =
    BookableSlotGenerationBlockedRange['source'];

export interface BookableSlotGenerationBlockedRangeGroup {
    source: BookableSlotGenerationBlockedRangeSource;
    sourceLabel: string;
    ranges: BookableSlotGenerationBlockedRange[];
}
export type BookableSlotGenerationDiagnostics = z.infer<
    typeof rawBookableSlotGenerationDiagnosticsSchema
>;
export type GeneratedBookableSlotDay = z.infer<
    typeof rawGeneratedBookableSlotDaySchema
>;
export type BookableSlotGenerationPreview = z.infer<
    typeof rawBookableSlotGenerationPreviewSchema
>;
export type GeneratedBookableSlotCommitResponse = z.infer<
    typeof rawGeneratedBookableSlotCommitResponseSchema
>;

export const isGeneratedBookableSlotPreviewDayRequiringAttention = (
    day: GeneratedBookableSlotDay,
) => day.slots.length === 0 || day.diagnostics.warnings.length > 0;

export type GeneratedBookableSlotPreviewDayBadgeType =
    | 'no_slots'
    | 'no_availability'
    | 'fully_blocked'
    | 'past_day'
    | 'too_short_remaining_range'
    | 'blocked_scheduled_lesson'
    | 'blocked_instructor_unavailability'
    | 'blocked_existing_bookable_slot'
    | 'replacement';

export type GeneratedBookableSlotPreviewDayBadgeTone =
    | 'default'
    | 'danger'
    | 'warning';

export type GeneratedBookableSlotPreviewAttentionFilter =
    | 'all'
    | 'no_slots'
    | BookableSlotGenerationWarningCode
    | 'blocked_scheduled_lesson'
    | 'blocked_instructor_unavailability'
    | 'blocked_existing_bookable_slot';

export interface GeneratedBookableSlotPreviewDayBadge {
    type: GeneratedBookableSlotPreviewDayBadgeType;
    count: number;
    tone: GeneratedBookableSlotPreviewDayBadgeTone;
}

export const getBookableSlotGenerationBlockedRangeGroups = (
    ranges: BookableSlotGenerationBlockedRange[],
): BookableSlotGenerationBlockedRangeGroup[] => {
    const groups: BookableSlotGenerationBlockedRangeGroup[] = [];

    const addGroup = (source: BookableSlotGenerationBlockedRangeSource) => {
        const sourceRanges = ranges.filter((range) => range.source === source);

        if (sourceRanges.length === 0) return;

        const [firstRange] = sourceRanges;

        groups.push({
            source,
            sourceLabel: firstRange.sourceLabel,
            ranges: sourceRanges,
        });
    };

    addGroup('scheduled_lesson');
    addGroup('instructor_unavailability');
    addGroup('existing_bookable_slot');

    return groups;
};

const countWarningsByCode = (
    day: GeneratedBookableSlotDay,
    code: BookableSlotGenerationWarningCode,
) => day.diagnostics.warnings.filter((warning) => warning.code === code).length;

const getWarningBadgeTone = (
    code: BookableSlotGenerationWarningCode,
): GeneratedBookableSlotPreviewDayBadgeTone => {
    if (code === 'too_short_remaining_range') {
        return 'warning';
    }

    return 'danger';
};

const addWarningBadge = (
    badges: GeneratedBookableSlotPreviewDayBadge[],
    day: GeneratedBookableSlotDay,
    code: BookableSlotGenerationWarningCode,
) => {
    const count = countWarningsByCode(day, code);

    if (count === 0) return;

    badges.push({
        type: code,
        count,
        tone: getWarningBadgeTone(code),
    });
};

const countBlockedRangesBySource = (
    day: GeneratedBookableSlotDay,
    source: BookableSlotGenerationBlockedRangeSource,
) =>
    day.diagnostics.blockedRanges.filter((range) => range.source === source)
        .length;

const getBlockedRangeBadgeType = (
    source: BookableSlotGenerationBlockedRangeSource,
): GeneratedBookableSlotPreviewDayBadgeType => {
    if (source === 'scheduled_lesson') return 'blocked_scheduled_lesson';
    if (source === 'instructor_unavailability') {
        return 'blocked_instructor_unavailability';
    }
    return 'blocked_existing_bookable_slot';
};

const addBlockedRangeBadge = (
    badges: GeneratedBookableSlotPreviewDayBadge[],
    day: GeneratedBookableSlotDay,
    source: BookableSlotGenerationBlockedRangeSource,
) => {
    const count = countBlockedRangesBySource(day, source);

    if (count === 0) return;

    badges.push({
        type: getBlockedRangeBadgeType(source),
        count,
        tone: 'default',
    });
};

const getBlockedRangeSourceFromAttentionFilter = (
    filter: GeneratedBookableSlotPreviewAttentionFilter,
): BookableSlotGenerationBlockedRangeSource | null => {
    if (filter === 'blocked_scheduled_lesson') return 'scheduled_lesson';
    if (filter === 'blocked_instructor_unavailability') {
        return 'instructor_unavailability';
    }
    if (filter === 'blocked_existing_bookable_slot') {
        return 'existing_bookable_slot';
    }
    return null;
};

export const getGeneratedBookableSlotPreviewDayBadges = (
    day: GeneratedBookableSlotDay,
): GeneratedBookableSlotPreviewDayBadge[] => {
    const badges: GeneratedBookableSlotPreviewDayBadge[] = [];

    if (day.slots.length === 0) {
        badges.push({ type: 'no_slots', count: 0, tone: 'danger' });
    }

    addWarningBadge(badges, day, 'no_availability');
    addWarningBadge(badges, day, 'fully_blocked');
    addWarningBadge(badges, day, 'past_day');
    addWarningBadge(badges, day, 'too_short_remaining_range');

    addBlockedRangeBadge(badges, day, 'scheduled_lesson');
    addBlockedRangeBadge(badges, day, 'instructor_unavailability');
    addBlockedRangeBadge(badges, day, 'existing_bookable_slot');

    if (day.diagnostics.replacementRanges.length > 0) {
        badges.push({
            type: 'replacement',
            count: day.diagnostics.replacementRanges.length,
            tone: 'default',
        });
    }

    return badges;
};

export const isGeneratedBookableSlotPreviewDayMatchingAttentionFilter = (
    day: GeneratedBookableSlotDay,
    filter: GeneratedBookableSlotPreviewAttentionFilter,
) => {
    if (filter === 'all') {
        return isGeneratedBookableSlotPreviewDayRequiringAttention(day);
    }

    if (filter === 'no_slots') {
        return day.slots.length === 0;
    }

    const blockedRangeSource = getBlockedRangeSourceFromAttentionFilter(filter);

    if (blockedRangeSource) {
        return day.diagnostics.blockedRanges.some(
            (range) => range.source === blockedRangeSource,
        );
    }

    return day.diagnostics.warnings.some((warning) => warning.code === filter);
};

export interface GeneratedBookableSlotPreviewSummary {
    totalDayCount: number;
    readyDayCount: number;
    attentionDayCount: number;
    noSlotDayCount: number;
    warningDayCount: number;
    blockedDayCount: number;
    blockedRangeCount: number;
    scheduledLessonBlockCount: number;
    instructorUnavailabilityBlockCount: number;
    existingBookableSlotBlockCount: number;
    replacementSlotCount: number;
    generatedSlotCount: number;
}

export const getGeneratedBookableSlotPreviewSummary = (
    preview: BookableSlotGenerationPreview,
): GeneratedBookableSlotPreviewSummary => {
    const totalDayCount = preview.days.length;
    const attentionDayCount = preview.days.filter(
        isGeneratedBookableSlotPreviewDayRequiringAttention,
    ).length;
    const noSlotDayCount = preview.days.filter(
        (day) => day.slots.length === 0,
    ).length;
    const warningDayCount = preview.days.filter(
        (day) => day.diagnostics.warnings.length > 0,
    ).length;
    const blockedDayCount = preview.days.filter(
        (day) => day.diagnostics.blockedRanges.length > 0,
    ).length;
    const blockedRangeCount = preview.days.reduce(
        (count, day) => count + day.diagnostics.blockedRanges.length,
        0,
    );
    const generatedSlotCount = preview.days.reduce(
        (count, day) => count + day.slots.length,
        0,
    );
    const scheduledLessonBlockCount = preview.days.reduce(
        (count, day) =>
            count + countBlockedRangesBySource(day, 'scheduled_lesson'),
        0,
    );
    const instructorUnavailabilityBlockCount = preview.days.reduce(
        (count, day) =>
            count +
            countBlockedRangesBySource(day, 'instructor_unavailability'),
        0,
    );
    const existingBookableSlotBlockCount = preview.days.reduce(
        (count, day) =>
            count + countBlockedRangesBySource(day, 'existing_bookable_slot'),
        0,
    );

    return {
        totalDayCount,
        readyDayCount: totalDayCount - attentionDayCount,
        attentionDayCount,
        noSlotDayCount,
        warningDayCount,
        blockedDayCount,
        blockedRangeCount,
        scheduledLessonBlockCount,
        instructorUnavailabilityBlockCount,
        existingBookableSlotBlockCount,
        replacementSlotCount: preview.existingSlotUuidsToDelete.length,
        generatedSlotCount,
    };
};

export interface BookableSlotDraft {
    id: string;
    date: string;
    startTime: string;
    endTime: string;
    durationMinutes: string;
}

export interface BookableSlotDraftValidationIssue {
    slotId?: string;
    message: string;
}

export interface BookableSlotDraftValidationResult {
    isValid: boolean;
    issues: BookableSlotDraftValidationIssue[];
}

export interface BookableSlotDraftGroup {
    date: string;
    slots: BookableSlotDraft[];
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

export interface BookableSlotDraftAvailabilityEvent {
    type: string;
    date: string;
    startTime: string;
    endTime: string;
    instructorUuid: string | null;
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

interface BuildNextBookableSlotDraftOptions {
    id: string;
    fallbackDate: string;
    preferredDurationMinutes: string | number;
}

interface CopyBookableSlotDraftOptions {
    id: string;
}

interface NextDraftSlotCandidate {
    date: string;
    startMinutes: number;
    endMinutes: number;
}

const dateSchema = z.iso.date();

export const isGeneratedBookableSlotDuration = (
    value: unknown,
): value is GeneratedBookableSlotDuration =>
    generatedBookableSlotDurationSchema.safeParse(value).success;

const getGeneratedBookableSlotDuration = (
    value: string | number,
): GeneratedBookableSlotDuration => {
    const duration = Number(value);
    if (isGeneratedBookableSlotDuration(duration)) return duration;
    return BOOKABLE_SLOT_GENERATION_DEFAULT_DURATION;
};

const formatMinutesAsTime = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;
    return `${String(hours).padStart(2, '0')}:${String(
        remainingMinutes,
    ).padStart(2, '0')}`;
};

const addDaysToIsoDate = (date: string, days: number) => {
    if (!dateSchema.safeParse(date).success) return null;

    const [year, month, day] = date.split('-').map(Number);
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

const getLastValidDraftSlot = (slots: readonly BookableSlotDraft[]) => {
    const normalizedSlots = slots
        .map((slot) => {
            const startTime = normalizeTimeHHmmInput(slot.startTime);
            const endTime = normalizeTimeHHmmInput(slot.endTime);

            if (!dateSchema.safeParse(slot.date).success) return null;
            if (!isTimeHHmm(startTime) || !isTimeHHmm(endTime)) return null;

            const startMinutes = timeToMinutes(startTime);
            const endMinutes = timeToMinutes(endTime);
            if (endMinutes <= startMinutes) return null;

            return {
                date: slot.date,
                startMinutes,
                endMinutes,
            };
        })
        .filter((slot): slot is NextDraftSlotCandidate => Boolean(slot))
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
    if (!isGeneratedBookableSlotDuration(durationMinutes)) return null;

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

const getDraftSlotLabel = (slot: BookableSlotDraft) =>
    getBookableSlotGenerationSlotLabel(slot);

const getNormalizedTime = (value: string) => normalizeTimeHHmmInput(value);

interface NormalizedAvailabilityRange {
    date: string;
    startMinutes: number;
    endMinutes: number;
}

const normalizeAvailabilityRange = (
    range: BookableSlotDraftAvailabilityRange,
): NormalizedAvailabilityRange | null => {
    const startTime = getNormalizedTime(range.startTime);
    const endTime = getNormalizedTime(range.endTime);

    if (!dateSchema.safeParse(range.date).success) return null;
    if (!isTimeHHmm(startTime) || !isTimeHHmm(endTime)) return null;

    const startMinutes = timeToMinutes(startTime);
    const endMinutes = timeToMinutes(endTime);
    if (endMinutes <= startMinutes) return null;

    return { date: range.date, startMinutes, endMinutes };
};

export const getBookableSlotDraftAvailabilityRangesFromEvents = (
    events: readonly BookableSlotDraftAvailabilityEvent[],
    instructorUuid?: string,
): BookableSlotDraftAvailabilityRange[] =>
    events
        .filter((event) => event.type === 'instructor_availability')
        .filter(
            (event) =>
                !instructorUuid || event.instructorUuid === instructorUuid,
        )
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
            message: `Slot ${label} ma niepoprawną datę.`,
        });
        hasError = true;
    }

    if (!isTimeHHmm(startTime) || !isTimeHHmm(endTime)) {
        issues.push({
            slotId: slot.id,
            message: `Slot ${label} ma niepoprawny format godzin.`,
        });
        hasError = true;
    }

    if (
        !generatedBookableSlotDurationSchema.safeParse(parsedDuration).success
    ) {
        issues.push({
            slotId: slot.id,
            message: `Slot ${label} musi mieć długość 60, 90 albo 120 minut.`,
        });
        hasError = true;
    }

    if (hasError) return null;

    const startMinutes = timeToMinutes(startTime);
    const endMinutes = timeToMinutes(endTime);

    if (startMinutes >= endMinutes) {
        issues.push({
            slotId: slot.id,
            message: `Slot ${label} musi kończyć się po godzinie rozpoczęcia.`,
        });
        return null;
    }

    const rangeDuration = endMinutes - startMinutes;
    if (rangeDuration !== parsedDuration) {
        issues.push({
            slotId: slot.id,
            message: `Slot ${label} trwa ${rangeDuration} min, ale wybrana długość to ${parsedDuration} min.`,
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

    const availabilityRangesByDate = new Map<
        string,
        NormalizedAvailabilityRange[]
    >();

    availabilityRanges.forEach((range) => {
        const normalizedRange = normalizeAvailabilityRange(range);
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
                    message: `Slot ${current.label} nachodzi na slot ${previous.label}.`,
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
                { message: 'Dodaj przynajmniej jeden slot do zapisania.' },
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
