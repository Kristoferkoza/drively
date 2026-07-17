// This file is now a thin barrel. The logic lives in three modules:
// - bookable-slot-generation-schemas: Zod schemas + API contract types
// - bookable-slot-generation-preview: preview badges / filters / summary
// - bookable-slot-generation-drafts: building and validating editable slots

export {
    BOOKABLE_SLOT_GENERATION_DEFAULT_DURATION,
    generatedBookableSlotDurationSchema,
    isGeneratedBookableSlotDuration,
    rawBookableSlotGenerationBlockedRangeSchema,
    rawBookableSlotGenerationDiagnosticsSchema,
    rawBookableSlotGenerationPreviewSchema,
    rawBookableSlotGenerationRangeSchema,
    rawBookableSlotGenerationReplacementRangeSchema,
    rawBookableSlotGenerationWarningSchema,
    rawGeneratedBookableSlotCommitResponseSchema,
    rawGeneratedBookableSlotDaySchema,
    rawGeneratedBookableSlotSchema,
} from './bookable-slot-generation-schemas';

export type {
    BookableSlotGenerationBlockedRange,
    BookableSlotGenerationBlockedRangeGroup,
    BookableSlotGenerationBlockedRangeSource,
    BookableSlotGenerationDiagnostics,
    BookableSlotGenerationPreview,
    BookableSlotGenerationRange,
    BookableSlotGenerationReplacementRange,
    BookableSlotGenerationWarning,
    BookableSlotGenerationWarningCode,
    GeneratedBookableSlot,
    GeneratedBookableSlotCommitResponse,
    GeneratedBookableSlotDay,
    GeneratedBookableSlotDuration,
} from './bookable-slot-generation-schemas';

export {
    getBookableSlotGenerationBlockedRangeGroups,
    getGeneratedBookableSlotPreviewDayBadges,
    getGeneratedBookableSlotPreviewSummary,
    isGeneratedBookableSlotPreviewDayMatchingAttentionFilter,
    isGeneratedBookableSlotPreviewDayRequiringAttention,
} from './bookable-slot-generation-preview';

export type {
    GeneratedBookableSlotPreviewAttentionFilter,
    GeneratedBookableSlotPreviewDayBadge,
    GeneratedBookableSlotPreviewDayBadgeTone,
    GeneratedBookableSlotPreviewDayBadgeType,
    GeneratedBookableSlotPreviewSummary,
} from './bookable-slot-generation-preview';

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
    BookableSlotDraftAvailabilityEvent,
    BookableSlotDraftAvailabilityRange,
    BookableSlotDraftGapWarning,
    BookableSlotDraftGroup,
    BookableSlotDraftValidationIssue,
    BookableSlotDraftValidationResult,
} from './bookable-slot-generation-drafts';
