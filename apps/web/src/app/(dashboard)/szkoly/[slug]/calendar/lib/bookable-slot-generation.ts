// A thin barrel: schemas, preview and drafts each live in their own module.

export {
    rawBookableSlotGenerationPreviewSchema,
    rawGeneratedBookableSlotCommitResponseSchema,
} from './schemas';

export type {
    BookableSlotGenerationBlockedRange,
    BookableSlotGenerationPreview,
    BookableSlotGenerationRange,
    BookableSlotGenerationReplacementRange,
    GeneratedBookableSlotCommitResponse,
    GeneratedBookableSlotDay,
} from './schemas';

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
    getBookableSlotGenerationSlotLabel,
    groupBookableSlotDraftsByDate,
    sortBookableSlotDraftsChronologically,
} from './bookable-slot-generation-drafts';

export {
    getBookableSlotDraftAvailabilityRangesFromEvents,
    getBookableSlotDraftGapWarnings,
    validateBookableSlotDrafts,
} from './bookable-slot-draft-validation';

export type {
    BookableSlotDraft,
    BookableSlotDraftGroup,
} from './bookable-slot-generation-drafts';

export type {
    BookableSlotDraftGapWarning,
    BookableSlotDraftValidationResult,
} from './bookable-slot-draft-validation';
