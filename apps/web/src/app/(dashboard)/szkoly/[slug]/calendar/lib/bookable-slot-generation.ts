// A thin barrel: schemas, preview and drafts each live in their own module.

export {
    BOOKABLE_SLOT_GENERATION_DEFAULT_DURATION,
    isGeneratedBookableSlotDuration,
    rawBookableSlotGenerationPreviewSchema,
    rawGeneratedBookableSlotCommitResponseSchema,
} from './bookable-slot-generation-schemas';

export type {
    BookableSlotGenerationBlockedRange,
    BookableSlotGenerationPreview,
    BookableSlotGenerationRange,
    BookableSlotGenerationReplacementRange,
    GeneratedBookableSlotCommitResponse,
    GeneratedBookableSlotDay,
} from './bookable-slot-generation-schemas';

export {
    getBookableSlotGenerationBlockedRangeGroups,
    getGeneratedBookableSlotPreviewDayBadges,
    getGeneratedBookableSlotPreviewSummary,
    isGeneratedBookableSlotPreviewDayMatchingAttentionFilter,
    isGeneratedBookableSlotPreviewDayRequiringAttention,
} from './bookable-slot-generation-preview';

export type { GeneratedBookableSlotPreviewAttentionFilter } from './bookable-slot-generation-preview';

export {
    buildNextBookableSlotDraft,
    calculateBookableSlotDraftEndTime,
    copyBookableSlotDraftToNextDay,
    countBookableSlotDraftsByDate,
    duplicateBookableSlotDraft,
    flattenBookableSlotGenerationPreview,
    getBookableSlotDraftAvailabilityRangesFromEvents,
    getBookableSlotDraftGapWarnings,
    getBookableSlotGenerationSlotLabel,
    groupBookableSlotDraftsByDate,
    sortBookableSlotDraftsChronologically,
    validateBookableSlotDrafts,
} from './bookable-slot-generation-drafts';

export type {
    BookableSlotDraft,
    BookableSlotDraftGapWarning,
    BookableSlotDraftGroup,
    BookableSlotDraftValidationResult,
} from './bookable-slot-generation-drafts';
