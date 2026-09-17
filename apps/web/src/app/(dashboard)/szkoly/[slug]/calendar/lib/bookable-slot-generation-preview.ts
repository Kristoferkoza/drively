import type {
    BookableSlotGenerationBlockedRange,
    BookableSlotGenerationBlockedRangeGroup,
    BookableSlotGenerationBlockedRangeSource,
    BookableSlotGenerationPreview,
    BookableSlotGenerationWarningCode,
    GeneratedBookableSlotDay,
} from './schemas';

export const isGeneratedBookableSlotPreviewDayRequiringAttention = (
    day: GeneratedBookableSlotDay,
) => day.slots.length === 0 || day.diagnostics.warnings.length > 0;

type GeneratedBookableSlotPreviewDayBadgeType =
    | 'no_slots'
    | 'no_availability'
    | 'fully_blocked'
    | 'past_day'
    | 'too_short_remaining_range'
    | 'blocked_scheduled_lesson'
    | 'blocked_instructor_unavailability'
    | 'blocked_existing_bookable_slot'
    | 'replacement';

type GeneratedBookableSlotPreviewDayBadgeTone =
    'default' | 'danger' | 'warning';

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
    switch (code) {
        case 'too_short_remaining_range':
            return 'warning';
        case 'no_availability':
        case 'fully_blocked':
        case 'past_day':
            return 'danger';
        default: {
            const _exhaustive: never = code;
            return _exhaustive;
        }
    }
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
    switch (source) {
        case 'scheduled_lesson':
            return 'blocked_scheduled_lesson';
        case 'instructor_unavailability':
            return 'blocked_instructor_unavailability';
        case 'existing_bookable_slot':
            return 'blocked_existing_bookable_slot';
        default: {
            const _exhaustive: never = source;
            return _exhaustive;
        }
    }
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
