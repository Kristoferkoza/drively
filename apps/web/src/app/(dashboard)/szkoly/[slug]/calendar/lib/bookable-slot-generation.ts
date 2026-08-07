// This file is now a thin barrel. The logic lives in three modules:
// - bookable-slot-generation-schemas: Zod schemas + API contract types
// - bookable-slot-generation-preview: preview badges / filters / summary
// - bookable-slot-generation-drafts: building and validating editable slots

export {
    BOOKABLE_SLOT_GENERATION_DEFAULT_DURATION,
    generatedBookableSlotDurationSchema,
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
