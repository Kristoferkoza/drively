// Ten plik jest teraz cienkim barrelem. Logika mieszka w trzech modulach:
// - bookable-slot-generation-schemas: schematy Zod + typy kontraktu API
// - bookable-slot-generation-preview: odznaki / filtry / podsumowanie podgladu
// - bookable-slot-generation-drafts: budowanie i walidacja edytowalnych slotow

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
